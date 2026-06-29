import { createReadStream, existsSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { UserVisibleError } from "../errors.js";
import { LoopEngine, type LoopRuntimeEvent } from "../loop/engine.js";
import type { ModelConfig } from "../model/config.js";
import type { ModelClient } from "../model/modelClient.js";
import { OpenAIChatModelClient } from "../model/openaiChatModelClient.js";
import { renderReport } from "../report.js";
import { SqliteArtifactStore } from "../storage/sqliteStore.js";
import {
  ArgumentMapSchema,
  AttackSetSchema,
  ClarificationStateSchema,
  ExpertLensSchema,
  JudgeTestSchema,
  PatchSetSchema,
} from "../types.js";

type ServerOptions = {
  dbPath?: string;
  staticDir?: string;
  modelFactory?: (config: ModelConfig) => ModelClient;
};

type JsonBody = Record<string, unknown>;

const defaultStaticDir = resolve(fileURLToPath(new URL("../../web", import.meta.url)));

export function createAgentLoopServer(options: ServerOptions = {}): Server {
  const dbPath = options.dbPath ?? process.env.AGENTLOOP_DB ?? "data/agentloop.sqlite";
  const staticDir = options.staticDir ?? defaultStaticDir;
  const modelFactory = options.modelFactory ?? ((config) => new OpenAIChatModelClient(config));

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const store = new SqliteArtifactStore(dbPath);
      store.initialize();

      if (req.method === "GET" && url.pathname === "/api/cases") {
        return sendJson(res, store.listCases().map((item) => summarizeCase(item)));
      }

      const caseRoute = matchCaseRoute(url.pathname);
      if (req.method === "GET" && caseRoute?.suffix === "") {
        const record = store.getCase(caseRoute.caseId);
        if (!record) throw new UserVisibleError("Case not found.");
        return sendJson(res, caseDetails(caseRoute.caseId, store));
      }

      if (req.method === "GET" && caseRoute?.suffix === "/report") {
        res.writeHead(200, { "content-type": "text/markdown; charset=utf-8" });
        res.end(renderReport(caseRoute.caseId, store));
        return;
      }

      if (req.method === "GET" && caseRoute?.suffix === "/logs") {
        return sendJson(res, store.listEvents(caseRoute.caseId));
      }

      if (req.method === "POST" && url.pathname === "/api/cases/start-stream") {
        const body = await readJson(req);
        const config = modelConfigFromBody(body);
        const claim = stringField(body, "claim");
        const scenario = optionalStringField(body, "scenario") ?? "debate";
        return runStream(res, store, async (emit) => {
          const engine = new LoopEngine(store, modelFactory(config), emit);
          const result = await engine.start({ originalClaim: claim, scenario });
          emit({
            caseId: result.caseRecord.id,
            stage: "case",
            eventType: "stage_completed",
            message: "Start complete.",
            payload: { case: result.caseRecord, details: caseDetails(result.caseRecord.id, store) },
          });
        });
      }

      if (req.method === "POST" && caseRoute?.suffix === "/answer-stream") {
        const body = await readJson(req);
        const config = modelConfigFromBody(body);
        const answer = stringField(body, "answer");
        return runStream(res, store, async (emit) => {
          const engine = new LoopEngine(store, modelFactory(config), emit);
          const result = await engine.answer(caseRoute.caseId, answer);
          emit({
            caseId: caseRoute.caseId,
            stage: "case",
            eventType: result.clarification.needsMoreInfo ? "awaiting_user" : "stage_completed",
            message: result.clarification.needsMoreInfo
              ? "Waiting for clarification answer."
              : "Ready to advance.",
            payload: { case: result.caseRecord, details: caseDetails(caseRoute.caseId, store) },
          });
        });
      }

      if (req.method === "POST" && caseRoute?.suffix === "/advance-stream") {
        const body = await readJson(req);
        const config = modelConfigFromBody(body);
        return runStream(res, store, async (emit) => {
          const engine = new LoopEngine(store, modelFactory(config), emit);
          const result = await engine.advance(caseRoute.caseId);
          emit({
            caseId: caseRoute.caseId,
            stage: "report",
            eventType: "report_ready",
            message: "Report ready.",
            payload: {
              case: result.caseRecord,
              completedStages: result.completedStages,
              details: caseDetails(caseRoute.caseId, store),
              report: renderReport(caseRoute.caseId, store),
            },
          });
        });
      }

      return serveStatic(req, res, staticDir);
    } catch (error) {
      return sendError(res, error);
    }
  });
}

function runStream(
  res: ServerResponse,
  store: SqliteArtifactStore,
  run: (emit: (event: LoopRuntimeEvent) => void) => Promise<void>,
): void {
  res.writeHead(200, {
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    connection: "keep-alive",
  });

  const emit = (event: LoopRuntimeEvent) => {
    const persisted = store.recordEvent({
      caseId: event.caseId,
      stage: event.stage,
      eventType: event.eventType,
      message: event.message,
      durationMs: event.durationMs,
      usedStructuredOutput: event.usedStructuredOutput,
      usedRepair: event.usedRepair,
    });
    res.write(JSON.stringify({ ...persisted, payload: event.payload ?? null }) + "\n");
  };

  run(emit)
    .then(() => res.end())
    .catch((error) => {
      res.write(
        JSON.stringify({
          eventType: "error",
          message: publicErrorMessage(error),
          payload: null,
        }) + "\n",
      );
      res.end();
    });
}

function caseDetails(caseId: string, store: SqliteArtifactStore) {
  const record = store.getCase(caseId);
  if (!record) throw new UserVisibleError("Case not found.");
  return {
    ...summarizeCase(record),
    id: record.id,
    originalClaim: record.originalClaim,
    answers: store.listAnswers(caseId),
    artifacts: {
      expertLens: store.getArtifact(caseId, "expert_lens", ExpertLensSchema),
      clarification: store.getArtifact(caseId, "clarification", ClarificationStateSchema),
      argumentMap: store.getArtifact(caseId, "argument_map", ArgumentMapSchema),
      attackSet: store.getArtifact(caseId, "attack_set", AttackSetSchema),
      patchSet: store.getArtifact(caseId, "patch_set", PatchSetSchema),
      judgeTest: store.getArtifact(caseId, "judge_test", JudgeTestSchema),
    },
    events: store.listEvents(caseId),
  };
}

function summarizeCase(record: {
  id: string;
  scenario: string;
  originalClaim: string;
  currentState: string;
  updatedAt: string;
  createdAt: string;
}) {
  return {
    id: record.id,
    scenario: record.scenario,
    state: record.currentState,
    claimPreview: record.originalClaim.length > 72
      ? record.originalClaim.slice(0, 72) + "..."
      : record.originalClaim,
    updatedAt: record.updatedAt,
    createdAt: record.createdAt,
  };
}

function matchCaseRoute(pathname: string): { caseId: string; suffix: string } | null {
  const match = pathname.match(/^\/api\/cases\/([^/]+)(.*)$/);
  if (!match) return null;
  return { caseId: decodeURIComponent(match[1] ?? ""), suffix: match[2] ?? "" };
}

async function readJson(req: IncomingMessage): Promise<JsonBody> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  if (chunks.length === 0) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new UserVisibleError("Request body must be a JSON object.");
    }
    return parsed as JsonBody;
  } catch (error) {
    if (error instanceof UserVisibleError) throw error;
    throw new UserVisibleError("Request body must be valid JSON.");
  }
}

function modelConfigFromBody(body: JsonBody): ModelConfig {
  const config = body.config;
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new UserVisibleError("Model config is required.");
  }
  const value = config as JsonBody;
  const apiKey = stringField(value, "apiKey");
  const model = stringField(value, "model");
  const baseURL = optionalStringField(value, "baseURL");
  return { apiKey, model, ...(baseURL ? { baseURL } : {}) };
}

function stringField(body: JsonBody, key: string): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new UserVisibleError(`${key} is required.`);
  }
  return value.trim();
}

function optionalStringField(body: JsonBody, key: string): string | undefined {
  const value = body[key];
  if (value == null) return undefined;
  if (typeof value !== "string") throw new UserVisibleError(`${key} must be a string.`);
  return value.trim() || undefined;
}

function sendJson(res: ServerResponse, payload: unknown): void {
  res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendError(res: ServerResponse, error: unknown): void {
  const status = error instanceof UserVisibleError ? 400 : 500;
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: publicErrorMessage(error) }));
}

function publicErrorMessage(error: unknown): string {
  if (error instanceof UserVisibleError) return error.message;
  return "Unexpected server error.";
}

async function serveStatic(req: IncomingMessage, res: ServerResponse, staticDir: string): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const url = new URL(req.url ?? "/", "http://localhost");
  const requestPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const normalized = normalize(decodeURIComponent(requestPath)).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = resolve(join(staticDir, normalized));
  if (!filePath.startsWith(resolve(staticDir)) || !existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  res.writeHead(200, { "content-type": contentType(filePath) });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

function contentType(filePath: string): string {
  switch (extname(filePath)) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}
