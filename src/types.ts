import { z } from "zod";

export const caseStates = [
  "intake",
  "lens_selected",
  "clarifying",
  "clarified",
  "argument_mapped",
  "attacked",
  "patched",
  "judged",
] as const;

export const artifactTypes = [
  "expert_lens",
  "clarification",
  "argument_map",
  "attack_set",
  "patch_set",
  "judge_test",
] as const;

export const eventTypes = [
  "case_created",
  "stage_started",
  "model_call_started",
  "model_call_completed",
  "stage_completed",
  "awaiting_user",
  "report_ready",
  "error",
] as const;

export const CaseStateSchema = z.enum(caseStates);
export const ArtifactTypeSchema = z.enum(artifactTypes);
export const EventTypeSchema = z.enum(eventTypes);

export type CaseState = z.infer<typeof CaseStateSchema>;
export type ArtifactType = z.infer<typeof ArtifactTypeSchema>;
export type EventType = z.infer<typeof EventTypeSchema>;

export const CaseRecordSchema = z.object({
  id: z.string(),
  scenario: z.string(),
  originalClaim: z.string(),
  currentState: CaseStateSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CaseRecord = z.infer<typeof CaseRecordSchema>;

export const ExpertLensSchema = z.object({
  domain: z.string(),
  expertName: z.string(),
  expertField: z.string(),
  whyThisLens: z.string(),
  bestFor: z.array(z.string()),
  blindspots: z.array(z.string()),
  questioningPrinciple: z.string(),
  firstQuestion: z.string(),
});

export type ExpertLens = z.infer<typeof ExpertLensSchema>;

export const ClarificationStateSchema = z.object({
  knownFacts: z.array(z.string()),
  missingInfo: z.array(z.string()),
  needsMoreInfo: z.boolean(),
  nextQuestion: z.string().nullable(),
  readySummary: z.string(),
});

export type ClarificationState = z.infer<typeof ClarificationStateSchema>;

export const ArgumentMapSchema = z.object({
  claim: z.string(),
  definitions: z.array(z.string()),
  grounds: z.array(z.string()),
  warrants: z.array(z.string()),
  backing: z.array(z.string()),
  qualifiers: z.array(z.string()),
  likelyVulnerabilities: z.array(z.string()),
});

export type ArgumentMap = z.infer<typeof ArgumentMapSchema>;

export const AttackSchema = z.object({
  title: z.string(),
  attackType: z.string(),
  argument: z.string(),
  severity: z.string(),
  likelyFollowUpQuestions: z.array(z.string()),
});

export const AttackSetSchema = z.object({
  attacks: z.array(AttackSchema),
  strongestAttack: z.string(),
});

export type AttackSet = z.infer<typeof AttackSetSchema>;

export const PatchSchema = z.object({
  attackTitle: z.string(),
  responseStrategy: z.string(),
  revisedClaimOrBoundary: z.string(),
  talkingPoints: z.array(z.string()),
  residualRisk: z.string(),
});

export const PatchSetSchema = z.object({
  patchedPosition: z.string(),
  patches: z.array(PatchSchema),
  remainingRisks: z.array(z.string()),
});

export type PatchSet = z.infer<typeof PatchSetSchema>;

export const JudgeTestSchema = z.object({
  scoreOutOf100: z.number(),
  likelyJudgeConcerns: z.array(z.string()),
  bestOpeningFrame: z.string(),
  crossExaminationDrills: z.array(z.string()),
  finalAdvice: z.string(),
});

export type JudgeTest = z.infer<typeof JudgeTestSchema>;

export const AnswerRecordSchema = z.object({
  id: z.number(),
  caseId: z.string(),
  question: z.string(),
  answer: z.string(),
  createdAt: z.string(),
});

export type AnswerRecord = z.infer<typeof AnswerRecordSchema>;

export type CreateCaseInput = {
  scenario: string;
  originalClaim: string;
};

export type ModelCallEvent = {
  caseId: string;
  stage: string;
  status: "ok" | "error";
  usedStructuredOutput: boolean;
  usedRepair: boolean;
  errorMessage?: string;
};

export const EventRecordSchema = z.object({
  id: z.number(),
  caseId: z.string(),
  stage: z.string(),
  eventType: EventTypeSchema,
  message: z.string(),
  durationMs: z.number().nullable(),
  usedStructuredOutput: z.boolean().nullable(),
  usedRepair: z.boolean().nullable(),
  createdAt: z.string(),
});

export type EventRecord = z.infer<typeof EventRecordSchema>;

export type CreateEventInput = {
  caseId: string;
  stage: string;
  eventType: EventType;
  message: string;
  durationMs?: number | null;
  usedStructuredOutput?: boolean | null;
  usedRepair?: boolean | null;
};
