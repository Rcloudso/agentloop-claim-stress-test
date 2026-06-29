import { UserVisibleError } from "../errors.js";
import { caseLanguageText, languageFor } from "../i18n/language.js";
import {
  argumentMapJsonSchema,
  attackSetJsonSchema,
  clarificationJsonSchema,
  expertLensJsonSchema,
  judgeTestJsonSchema,
  patchSetJsonSchema,
} from "../jsonSchemas.js";
import type { ModelClient } from "../model/modelClient.js";
import type { ArtifactStore } from "../storage/artifactStore.js";
import {
  ArgumentMapSchema,
  AttackSetSchema,
  ClarificationStateSchema,
  ExpertLensSchema,
  JudgeTestSchema,
  PatchSetSchema,
  type ArgumentMap,
  type AttackSet,
  type CaseRecord,
  type ClarificationState,
  type CreateEventInput,
  type CreateCaseInput,
  type ExpertLens,
  type JudgeTest,
  type PatchSet,
} from "../types.js";
import { nextAutomaticState } from "./transitions.js";
import {
  argumentMapMessages,
  attackMessages,
  clarificationMessages,
  judgeMessages,
  lensMessages,
  patchMessages,
} from "./prompts.js";

export type StartResult = {
  caseRecord: CaseRecord;
  lens: ExpertLens;
  clarification: ClarificationState;
};

export type AnswerResult = {
  caseRecord: CaseRecord;
  clarification: ClarificationState;
};

export type AdvanceResult = {
  caseRecord: CaseRecord;
  completedStages: string[];
};

export type LoopRuntimeEvent = CreateEventInput & {
  payload?: unknown;
};

export type LoopEventSink = (event: LoopRuntimeEvent) => void;

export class LoopEngine {
  constructor(
    private readonly store: ArtifactStore,
    private readonly model: ModelClient,
    private readonly eventSink?: LoopEventSink,
  ) {}

  async start(input: CreateCaseInput): Promise<StartResult> {
    const caseRecord = this.store.createCase(input);
    this.emit({
      caseId: caseRecord.id,
      stage: "case",
      eventType: "case_created",
      message: "Case created.",
      payload: { case: caseRecord },
    });
    const lensStarted = Date.now();
    this.emit({
      caseId: caseRecord.id,
      stage: "lens_select",
      eventType: "stage_started",
      message: "Selecting expert method lens.",
    });
    const lens = await this.generate(caseRecord.id, {
      stage: "lens_select",
      schemaName: "expert_lens",
      schema: ExpertLensSchema,
      jsonSchema: expertLensJsonSchema,
      messages: lensMessages(caseRecord),
    });

    this.store.saveArtifact(caseRecord.id, "expert_lens", lens);
    this.store.updateState(caseRecord.id, "lens_selected");
    this.emit({
      caseId: caseRecord.id,
      stage: "lens_select",
      eventType: "stage_completed",
      message: "Expert method lens selected.",
      durationMs: Date.now() - lensStarted,
      payload: { lens },
    });

    const clarification: ClarificationState = {
      knownFacts: localizedInitialFacts(caseRecord),
      missingInfo: [],
      needsMoreInfo: true,
      nextQuestion: lens.firstQuestion,
      readySummary: "",
    };
    this.store.saveArtifact(caseRecord.id, "clarification", clarification);
    const updated = this.store.updateState(caseRecord.id, "clarifying");
    this.emit({
      caseId: caseRecord.id,
      stage: "clarify",
      eventType: "awaiting_user",
      message: "Waiting for clarification answer.",
      payload: { case: updated, clarification },
    });

    return { caseRecord: updated, lens, clarification };
  }

  async answer(caseId: string, answer: string): Promise<AnswerResult> {
    const caseRecord = this.requireCase(caseId);
    if (caseRecord.currentState !== "clarifying") {
      throw new UserVisibleError(`Case ${caseId} is not waiting for clarification.`);
    }

    const lens = this.requireLens(caseId);
    const previous = this.requireClarification(caseId);
    const question = previous.nextQuestion ?? lens.firstQuestion;
    this.store.saveAnswer(caseId, question, answer);
    const answers = this.store.listAnswers(caseId);

    const started = Date.now();
    this.emit({
      caseId,
      stage: "clarify",
      eventType: "stage_started",
      message: "Updating clarification state.",
    });
    const clarification = await this.generate(caseId, {
      stage: "clarify",
      schemaName: "clarification_state",
      schema: ClarificationStateSchema,
      jsonSchema: clarificationJsonSchema,
      messages: clarificationMessages(caseRecord, lens, previous, answers),
    });

    const normalized = normalizeClarification(clarification);
    this.store.saveArtifact(caseId, "clarification", normalized);
    const updated = normalized.needsMoreInfo
      ? this.store.updateState(caseId, "clarifying")
      : this.store.updateState(caseId, "clarified");

    this.emit({
      caseId,
      stage: "clarify",
      eventType: normalized.needsMoreInfo ? "awaiting_user" : "stage_completed",
      message: normalized.needsMoreInfo
        ? "Waiting for another clarification answer."
        : "Clarification complete.",
      durationMs: Date.now() - started,
      payload: { case: updated, clarification: normalized },
    });

    return { caseRecord: updated, clarification: normalized };
  }

  async advance(caseId: string): Promise<AdvanceResult> {
    let caseRecord = this.requireCase(caseId);
    const completedStages: string[] = [];

    if (caseRecord.currentState === "clarifying") {
      const clarification = this.requireClarification(caseId);
      if (clarification.needsMoreInfo) {
        throw new UserVisibleError(
          `Case ${caseId} still needs clarification: ${clarification.nextQuestion ?? "answer the next question"}`,
        );
      }
      caseRecord = this.store.updateState(caseId, "clarified");
    }

    while (nextAutomaticState(caseRecord.currentState)) {
      switch (caseRecord.currentState) {
        case "clarified":
          await this.runStage(caseId, "argument_map", "Building argument map.", async () =>
            this.buildArgumentMap(caseRecord),
          );
          completedStages.push("argument_map");
          caseRecord = this.store.updateState(caseId, "argument_mapped");
          break;
        case "argument_mapped":
          await this.runStage(caseId, "red_team", "Running red-team attacks.", async () =>
            this.runAttacks(caseRecord),
          );
          completedStages.push("red_team");
          caseRecord = this.store.updateState(caseId, "attacked");
          break;
        case "attacked":
          await this.runStage(caseId, "patch", "Patching position.", async () =>
            this.patchPosition(caseRecord),
          );
          completedStages.push("patch");
          caseRecord = this.store.updateState(caseId, "patched");
          break;
        case "patched":
          await this.runStage(caseId, "judge_test", "Running judge test.", async () =>
            this.judge(caseRecord),
          );
          completedStages.push("judge_test");
          caseRecord = this.store.updateState(caseId, "judged");
          break;
        default:
          throw new UserVisibleError(`Cannot advance case from state: ${caseRecord.currentState}`);
      }
    }

    return { caseRecord, completedStages };
  }

  private async buildArgumentMap(caseRecord: CaseRecord): Promise<ArgumentMap> {
    const lens = this.requireLens(caseRecord.id);
    const clarification = this.requireClarification(caseRecord.id);
    const answers = this.store.listAnswers(caseRecord.id);
    const argumentMap = await this.generate(caseRecord.id, {
      stage: "argument_map",
      schemaName: "argument_map",
      schema: ArgumentMapSchema,
      jsonSchema: argumentMapJsonSchema,
      messages: argumentMapMessages(caseRecord, lens, clarification, answers),
    });
    this.store.saveArtifact(caseRecord.id, "argument_map", argumentMap);
    return argumentMap;
  }

  private async runAttacks(caseRecord: CaseRecord): Promise<AttackSet> {
    const lens = this.requireLens(caseRecord.id);
    const argumentMap = this.requireArgumentMap(caseRecord.id);
    const attackSet = await this.generate(caseRecord.id, {
      stage: "red_team",
      schemaName: "attack_set",
      schema: AttackSetSchema,
      jsonSchema: attackSetJsonSchema,
      messages: attackMessages(caseRecord, lens, argumentMap),
    });
    this.store.saveArtifact(caseRecord.id, "attack_set", attackSet);
    return attackSet;
  }

  private async patchPosition(caseRecord: CaseRecord): Promise<PatchSet> {
    const argumentMap = this.requireArgumentMap(caseRecord.id);
    const attackSet = this.requireAttackSet(caseRecord.id);
    const patchSet = await this.generate(caseRecord.id, {
      stage: "patch",
      schemaName: "patch_set",
      schema: PatchSetSchema,
      jsonSchema: patchSetJsonSchema,
      messages: patchMessages(caseRecord, argumentMap, attackSet),
    });
    this.store.saveArtifact(caseRecord.id, "patch_set", patchSet);
    return patchSet;
  }

  private async judge(caseRecord: CaseRecord): Promise<JudgeTest> {
    const argumentMap = this.requireArgumentMap(caseRecord.id);
    const attackSet = this.requireAttackSet(caseRecord.id);
    const patchSet = this.requirePatchSet(caseRecord.id);
    const judgeTest = await this.generate(caseRecord.id, {
      stage: "judge_test",
      schemaName: "judge_test",
      schema: JudgeTestSchema,
      jsonSchema: judgeTestJsonSchema,
      messages: judgeMessages(caseRecord, argumentMap, attackSet, patchSet),
    });
    this.store.saveArtifact(caseRecord.id, "judge_test", judgeTest);
    return judgeTest;
  }

  private async generate<T>(
    caseId: string,
    input: Parameters<ModelClient["generateObject"]>[0] & { schema: import("zod").ZodSchema<T> },
  ): Promise<T> {
    const started = Date.now();
    this.emit({
      caseId,
      stage: input.stage,
      eventType: "model_call_started",
      message: "Model call started.",
    });
    try {
      const result = await this.model.generateObject(input);
      this.store.recordModelCall({
        caseId,
        stage: input.stage,
        status: "ok",
        usedStructuredOutput: result.usedStructuredOutput,
        usedRepair: result.usedRepair,
      });
      this.emit({
        caseId,
        stage: input.stage,
        eventType: "model_call_completed",
        message: "Model call completed.",
        durationMs: Date.now() - started,
        usedStructuredOutput: result.usedStructuredOutput,
        usedRepair: result.usedRepair,
      });
      return result.value;
    } catch (error) {
      this.store.recordModelCall({
        caseId,
        stage: input.stage,
        status: "error",
        usedStructuredOutput: false,
        usedRepair: false,
        errorMessage: "model_call_failed",
      });
      this.emit({
        caseId,
        stage: input.stage,
        eventType: "error",
        message: "Model call failed.",
        durationMs: Date.now() - started,
      });
      throw error;
    }
  }

  private async runStage<T>(
    caseId: string,
    stage: string,
    message: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const started = Date.now();
    this.emit({ caseId, stage, eventType: "stage_started", message });
    try {
      const result = await fn();
      this.emit({
        caseId,
        stage,
        eventType: "stage_completed",
        message: `${message} Complete.`,
        durationMs: Date.now() - started,
        payload: { [stage]: result },
      });
      return result;
    } catch (error) {
      this.emit({
        caseId,
        stage,
        eventType: "error",
        message: `${message} Failed.`,
        durationMs: Date.now() - started,
      });
      throw error;
    }
  }

  private emit(event: LoopRuntimeEvent): void {
    this.eventSink?.(event);
  }

  private requireCase(caseId: string): CaseRecord {
    const record = this.store.getCase(caseId);
    if (!record) {
      throw new UserVisibleError(`Case not found: ${caseId}`);
    }
    return record;
  }

  private requireLens(caseId: string): ExpertLens {
    const lens = this.store.getArtifact(caseId, "expert_lens", ExpertLensSchema);
    if (!lens) {
      throw new UserVisibleError(`Case ${caseId} has no expert lens yet.`);
    }
    return lens;
  }

  private requireClarification(caseId: string): ClarificationState {
    const clarification = this.store.getArtifact(caseId, "clarification", ClarificationStateSchema);
    if (!clarification) {
      throw new UserVisibleError(`Case ${caseId} has no clarification state yet.`);
    }
    return clarification;
  }

  private requireArgumentMap(caseId: string): ArgumentMap {
    const artifact = this.store.getArtifact(caseId, "argument_map", ArgumentMapSchema);
    if (!artifact) {
      throw new UserVisibleError(`Case ${caseId} has no argument map yet.`);
    }
    return artifact;
  }

  private requireAttackSet(caseId: string): AttackSet {
    const artifact = this.store.getArtifact(caseId, "attack_set", AttackSetSchema);
    if (!artifact) {
      throw new UserVisibleError(`Case ${caseId} has no attack set yet.`);
    }
    return artifact;
  }

  private requirePatchSet(caseId: string): PatchSet {
    const artifact = this.store.getArtifact(caseId, "patch_set", PatchSetSchema);
    if (!artifact) {
      throw new UserVisibleError(`Case ${caseId} has no patch set yet.`);
    }
    return artifact;
  }
}

function normalizeClarification(input: ClarificationState): ClarificationState {
  if (input.needsMoreInfo && !input.nextQuestion?.trim()) {
    throw new UserVisibleError("Clarification requested more information but did not provide a next question.");
  }

  return {
    ...input,
    nextQuestion: input.needsMoreInfo ? input.nextQuestion : null,
  };
}

function localizedInitialFacts(caseRecord: CaseRecord): string[] {
  const labels = languageFor(caseLanguageText(caseRecord.originalClaim, caseRecord.scenario)).labels;
  return [
    `${labels.scenario}: ${caseRecord.scenario}`,
    `${labels.originalClaim}: ${caseRecord.originalClaim}`,
  ];
}
