import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { UserVisibleError } from "../errors.js";
import { assertTransition } from "../loop/transitions.js";
import {
  AnswerRecordSchema,
  CaseRecordSchema,
  EventRecordSchema,
  type AnswerRecord,
  type ArtifactType,
  type CaseRecord,
  type CaseState,
  type CreateEventInput,
  type CreateCaseInput,
  type EventRecord,
  type ModelCallEvent,
} from "../types.js";
import type { ArtifactStore } from "./artifactStore.js";
import type { z } from "zod";

type CaseRow = {
  id: string;
  scenario: string;
  original_claim: string;
  current_state: CaseState;
  created_at: string;
  updated_at: string;
};

type AnswerRow = {
  id: number;
  case_id: string;
  question: string;
  answer: string;
  created_at: string;
};

type EventRow = {
  id: number;
  case_id: string;
  stage: string;
  event_type: EventRecord["eventType"];
  message: string;
  duration_ms: number | null;
  used_structured_output: number | null;
  used_repair: number | null;
  created_at: string;
};

export class SqliteArtifactStore implements ArtifactStore {
  private db: Database.Database;

  constructor(private readonly dbPath: string) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
  }

  initialize(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        scenario TEXT NOT NULL,
        original_claim TEXT NOT NULL,
        current_state TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id TEXT NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(case_id) REFERENCES cases(id)
      );

      CREATE TABLE IF NOT EXISTS artifacts (
        case_id TEXT NOT NULL,
        type TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY(case_id, type),
        FOREIGN KEY(case_id) REFERENCES cases(id)
      );

      CREATE TABLE IF NOT EXISTS model_calls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id TEXT NOT NULL,
        stage TEXT NOT NULL,
        status TEXT NOT NULL,
        used_structured_output INTEGER NOT NULL,
        used_repair INTEGER NOT NULL,
        error_message TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY(case_id) REFERENCES cases(id)
      );

      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id TEXT NOT NULL,
        stage TEXT NOT NULL,
        event_type TEXT NOT NULL,
        message TEXT NOT NULL,
        duration_ms INTEGER,
        used_structured_output INTEGER,
        used_repair INTEGER,
        created_at TEXT NOT NULL,
        FOREIGN KEY(case_id) REFERENCES cases(id)
      );
    `);
  }

  createCase(input: CreateCaseInput): CaseRecord {
    const now = new Date().toISOString();
    const record: CaseRecord = {
      id: randomUUID(),
      scenario: input.scenario,
      originalClaim: input.originalClaim,
      currentState: "intake",
      createdAt: now,
      updatedAt: now,
    };

    this.db
      .prepare(
        `INSERT INTO cases (id, scenario, original_claim, current_state, created_at, updated_at)
         VALUES (@id, @scenario, @originalClaim, @currentState, @createdAt, @updatedAt)`,
      )
      .run(record);

    return record;
  }

  getCase(caseId: string): CaseRecord | null {
    const row = this.db.prepare("SELECT * FROM cases WHERE id = ?").get(caseId) as CaseRow | undefined;
    return row ? this.mapCase(row) : null;
  }

  listCases(): CaseRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM cases ORDER BY created_at DESC")
      .all() as CaseRow[];
    return rows.map((row) => this.mapCase(row));
  }

  updateState(caseId: string, state: CaseState): CaseRecord {
    const existing = this.requireCase(caseId);
    assertTransition(existing.currentState, state);
    const updatedAt = new Date().toISOString();
    this.db
      .prepare("UPDATE cases SET current_state = ?, updated_at = ? WHERE id = ?")
      .run(state, updatedAt, caseId);
    return this.requireCase(caseId);
  }

  saveAnswer(caseId: string, question: string, answer: string): AnswerRecord {
    this.requireCase(caseId);
    const createdAt = new Date().toISOString();
    const result = this.db
      .prepare("INSERT INTO answers (case_id, question, answer, created_at) VALUES (?, ?, ?, ?)")
      .run(caseId, question, answer, createdAt);

    return AnswerRecordSchema.parse({
      id: Number(result.lastInsertRowid),
      caseId,
      question,
      answer,
      createdAt,
    });
  }

  listAnswers(caseId: string): AnswerRecord[] {
    this.requireCase(caseId);
    const rows = this.db
      .prepare("SELECT * FROM answers WHERE case_id = ? ORDER BY id ASC")
      .all(caseId) as AnswerRow[];
    return rows.map((row) =>
      AnswerRecordSchema.parse({
        id: row.id,
        caseId: row.case_id,
        question: row.question,
        answer: row.answer,
        createdAt: row.created_at,
      }),
    );
  }

  saveArtifact<T>(caseId: string, type: ArtifactType, payload: T): void {
    this.requireCase(caseId);
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO artifacts (case_id, type, payload, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(case_id, type) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
      )
      .run(caseId, type, JSON.stringify(payload), now, now);
  }

  getArtifact<T>(caseId: string, type: ArtifactType, schema: z.ZodSchema<T>): T | null {
    this.requireCase(caseId);
    const row = this.db
      .prepare("SELECT payload FROM artifacts WHERE case_id = ? AND type = ?")
      .get(caseId, type) as { payload: string } | undefined;
    return row ? schema.parse(JSON.parse(row.payload)) : null;
  }

  recordModelCall(event: ModelCallEvent): void {
    this.db
      .prepare(
        `INSERT INTO model_calls (
          case_id,
          stage,
          status,
          used_structured_output,
          used_repair,
          error_message,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.caseId,
        event.stage,
        event.status,
        event.usedStructuredOutput ? 1 : 0,
        event.usedRepair ? 1 : 0,
        event.errorMessage ?? null,
        new Date().toISOString(),
      );
  }

  recordEvent(event: CreateEventInput): EventRecord {
    this.requireCase(event.caseId);
    const createdAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          case_id,
          stage,
          event_type,
          message,
          duration_ms,
          used_structured_output,
          used_repair,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.caseId,
        event.stage,
        event.eventType,
        event.message,
        event.durationMs ?? null,
        event.usedStructuredOutput == null ? null : event.usedStructuredOutput ? 1 : 0,
        event.usedRepair == null ? null : event.usedRepair ? 1 : 0,
        createdAt,
      );

    return EventRecordSchema.parse({
      id: Number(result.lastInsertRowid),
      caseId: event.caseId,
      stage: event.stage,
      eventType: event.eventType,
      message: event.message,
      durationMs: event.durationMs ?? null,
      usedStructuredOutput: event.usedStructuredOutput ?? null,
      usedRepair: event.usedRepair ?? null,
      createdAt,
    });
  }

  listEvents(caseId: string): EventRecord[] {
    this.requireCase(caseId);
    const rows = this.db
      .prepare("SELECT * FROM events WHERE case_id = ? ORDER BY id ASC")
      .all(caseId) as EventRow[];
    return rows.map((row) =>
      EventRecordSchema.parse({
        id: row.id,
        caseId: row.case_id,
        stage: row.stage,
        eventType: row.event_type,
        message: row.message,
        durationMs: row.duration_ms,
        usedStructuredOutput:
          row.used_structured_output == null ? null : Boolean(row.used_structured_output),
        usedRepair: row.used_repair == null ? null : Boolean(row.used_repair),
        createdAt: row.created_at,
      }),
    );
  }

  private requireCase(caseId: string): CaseRecord {
    const record = this.getCase(caseId);
    if (!record) {
      throw new UserVisibleError(`Case not found: ${caseId}`);
    }
    return record;
  }

  private mapCase(row: CaseRow): CaseRecord {
    return CaseRecordSchema.parse({
      id: row.id,
      scenario: row.scenario,
      originalClaim: row.original_claim,
      currentState: row.current_state,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }
}
