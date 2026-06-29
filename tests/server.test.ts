import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createAgentLoopServer } from "../src/server/server.js";
import type { GenerateObjectInput, GenerateObjectResult, ModelClient } from "../src/model/modelClient.js";

const lens = {
  domain: "argumentation",
  expertName: "Stephen Toulmin",
  expertField: "argumentation theory",
  whyThisLens: "It is ideal for claim stress testing.",
  bestFor: ["argument maps"],
  blindspots: ["stage delivery"],
  questioningPrinciple: "Ask the question that reduces the most uncertainty.",
  firstQuestion: "What is the judging standard?",
};

const clarification = {
  knownFacts: ["debate", "teacher judges"],
  missingInfo: [],
  needsMoreInfo: false,
  nextQuestion: null,
  readySummary: "The claim is ready.",
};

const argumentMap = {
  claim: "AI tools should replace most homework.",
  definitions: ["Homework means routine practice."],
  grounds: ["AI can personalize practice."],
  warrants: ["Personalized feedback improves learning."],
  backing: ["Education technology research."],
  qualifiers: ["Most, not all."],
  likelyVulnerabilities: ["Equity"],
};

const attackSet = {
  attacks: [
    {
      title: "Equity gap",
      attackType: "access",
      argument: "Students without devices are disadvantaged.",
      severity: "high",
      likelyFollowUpQuestions: ["Who pays for access?"],
    },
  ],
  strongestAttack: "Equity gap",
};

const patchSet = {
  patchedPosition: "AI tools should replace routine homework where access is guaranteed.",
  patches: [
    {
      attackTitle: "Equity gap",
      responseStrategy: "Add an access condition.",
      revisedClaimOrBoundary: "Only where school-provided access exists.",
      talkingPoints: ["The claim is conditional."],
      residualRisk: "Implementation burden remains.",
    },
  ],
  remainingRisks: ["implementation burden"],
};

const judgeTest = {
  scoreOutOf100: 78,
  likelyJudgeConcerns: ["access"],
  bestOpeningFrame: "Routine homework is a feedback problem.",
  crossExaminationDrills: ["What counts as routine?"],
  finalAdvice: "Lead with the narrowed claim.",
};

const servers: Array<{ close: () => Promise<void> }> = [];

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => server.close()));
});

describe("local web server streaming API", () => {
  it("streams start events and persists user-readable logs", async () => {
    const { baseUrl } = await startTestServer([lens]);
    const events = await postStream(`${baseUrl}/api/cases/start-stream`, {
      claim: "AI tools should replace most homework.",
      scenario: "debate",
      config: { apiKey: "sk-test", model: "model-a" },
    });

    expect(events.map((event) => event.eventType)).toEqual(
      expect.arrayContaining([
        "case_created",
        "stage_started",
        "model_call_started",
        "model_call_completed",
        "stage_completed",
        "awaiting_user",
      ]),
    );

    const caseId = events.find((event) => event.eventType === "case_created")?.caseId;
    expect(caseId).toBeTruthy();
    const logs = await fetchJson<Array<Record<string, unknown>>>(`${baseUrl}/api/cases/${caseId}/logs`);
    expect(logs.length).toBeGreaterThan(0);
  });

  it("runs answer and advance streams without exposing model secrets in SQLite", async () => {
    const secret = "sk-web-secret";
    const privateModel = "private-web-model";
    const privateBaseURL = "https://private-web.example/v1";
    const { baseUrl, dbPath } = await startTestServer([
      lens,
      clarification,
      argumentMap,
      attackSet,
      patchSet,
      judgeTest,
    ]);

    const startEvents = await postStream(`${baseUrl}/api/cases/start-stream`, {
      claim: "AI tools should replace most homework.",
      scenario: "debate",
      config: { apiKey: secret, model: privateModel, baseURL: privateBaseURL },
    });
    const caseId = startEvents.find((event) => event.eventType === "case_created")?.caseId;
    expect(caseId).toBeTruthy();

    const answerEvents = await postStream(`${baseUrl}/api/cases/${caseId}/answer-stream`, {
      answer: "Teachers judge feasibility.",
      config: { apiKey: secret, model: privateModel, baseURL: privateBaseURL },
    });
    expect(answerEvents.map((event) => event.eventType)).toContain("stage_completed");

    const advanceEvents = await postStream(`${baseUrl}/api/cases/${caseId}/advance-stream`, {
      config: { apiKey: secret, model: privateModel, baseURL: privateBaseURL },
    });
    expect(advanceEvents.map((event) => event.eventType)).toContain("report_ready");

    const bytes = readFileSync(dbPath, "utf8");
    expect(bytes).not.toContain(secret);
    expect(bytes).not.toContain(privateModel);
    expect(bytes).not.toContain(privateBaseURL);
  });

  it("returns a safe error when model config is missing", async () => {
    const { baseUrl } = await startTestServer([lens]);
    const response = await fetch(`${baseUrl}/api/cases/start-stream`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ claim: "test" }),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Model config is required." });
  });
});

async function startTestServer(outputs: unknown[]) {
  const dir = mkdtempSync(join(tmpdir(), "agentloop-server-"));
  const dbPath = join(dir, "test.sqlite");
  const server = createAgentLoopServer({
    dbPath,
    staticDir: join(process.cwd(), "web"),
    modelFactory: () => new QueueModelClient(outputs),
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push({ close: () => new Promise((resolve) => server.close(() => resolve())) });
  const address = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${address.port}`, dbPath };
}

async function postStream(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  expect(response.ok).toBe(true);
  return parseNdjson(await response.text());
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  expect(response.ok).toBe(true);
  return response.json() as Promise<T>;
}

function parseNdjson(raw: string): Array<Record<string, unknown>> {
  return raw
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
}

class QueueModelClient implements ModelClient {
  constructor(private readonly outputs: unknown[]) {}

  async generateObject<T>(input: GenerateObjectInput<T>): Promise<GenerateObjectResult<T>> {
    const next = this.outputs.shift();
    return {
      value: input.schema.parse(next),
      usedStructuredOutput: true,
      usedRepair: false,
    };
  }
}
