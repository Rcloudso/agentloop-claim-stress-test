import type { z } from "zod";
import type {
  AnswerRecord,
  ArtifactType,
  CaseRecord,
  CaseState,
  CreateEventInput,
  CreateCaseInput,
  EventRecord,
  ModelCallEvent,
} from "../types.js";

export interface ArtifactStore {
  initialize(): void;
  createCase(input: CreateCaseInput): CaseRecord;
  getCase(caseId: string): CaseRecord | null;
  listCases(): CaseRecord[];
  updateState(caseId: string, state: CaseState): CaseRecord;
  saveAnswer(caseId: string, question: string, answer: string): AnswerRecord;
  listAnswers(caseId: string): AnswerRecord[];
  saveArtifact<T>(caseId: string, type: ArtifactType, payload: T): void;
  getArtifact<T>(caseId: string, type: ArtifactType, schema: z.ZodSchema<T>): T | null;
  recordModelCall(event: ModelCallEvent): void;
  recordEvent(event: CreateEventInput): EventRecord;
  listEvents(caseId: string): EventRecord[];
}
