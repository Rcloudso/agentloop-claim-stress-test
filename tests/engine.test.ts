import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LoopEngine } from "../src/loop/engine.js";
import type { GenerateObjectInput, GenerateObjectResult, ModelClient } from "../src/model/modelClient.js";
import { OpenAIChatModelClient } from "../src/model/openaiChatModelClient.js";
import { SqliteArtifactStore } from "../src/storage/sqliteStore.js";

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
  readySummary: "The claim is ready for a first stress test.",
};

const argumentMap = {
  claim: "AI tools should replace most homework.",
  definitions: ["Homework means routine practice outside class."],
  grounds: ["AI can personalize practice."],
  warrants: ["Personalized feedback improves learning."],
  backing: ["Education technology research."],
  qualifiers: ["Most, not all, homework."],
  likelyVulnerabilities: ["Equity", "overclaiming"],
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
      talkingPoints: ["The claim is conditional.", "Access is part of implementation."],
      residualRisk: "Judges may still see the condition as too large.",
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

describe("LoopEngine", () => {
  it("runs start, clarification stop, and all automatic stages", async () => {
    const store = createStore();
    const model = new QueueModelClient([lens, clarification, argumentMap, attackSet, patchSet, judgeTest]);
    const engine = new LoopEngine(store, model);

    const started = await engine.start({
      scenario: "debate",
      originalClaim: "AI tools should replace most homework.",
    });
    expect(started.caseRecord.currentState).toBe("clarifying");
    expect(started.clarification.nextQuestion).toBe("What is the judging standard?");

    const answered = await engine.answer(started.caseRecord.id, "Teachers judge practical feasibility.");
    expect(answered.caseRecord.currentState).toBe("clarified");

    const advanced = await engine.advance(started.caseRecord.id);
    expect(advanced.caseRecord.currentState).toBe("judged");
    expect(advanced.completedStages).toEqual(["argument_map", "red_team", "patch", "judge_test"]);
  });

  it("does not persist API key, model name, or base URL", async () => {
    const store = createStore();
    const secret = "sk-super-secret";
    const privateModel = "private-model-name";
    const privateBaseURL = "https://private-endpoint.example/v1";
    const client = new OpenAIChatModelClient(
      { apiKey: secret, model: privateModel, baseURL: privateBaseURL },
      async () => ({ choices: [{ message: { content: JSON.stringify(lens) } }] }),
    );
    const engine = new LoopEngine(store, client);

    await engine.start({
      scenario: "debate",
      originalClaim: "School uniforms improve equality.",
    });

    const bytes = readFileSync(store.dbPathForTest, "utf8");
    expect(bytes).not.toContain(secret);
    expect(bytes).not.toContain(privateModel);
    expect(bytes).not.toContain(privateBaseURL);
  });
});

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

function createStore(): SqliteArtifactStore & { dbPathForTest: string } {
  const dir = mkdtempSync(join(tmpdir(), "agentloop-"));
  const dbPath = join(dir, "test.sqlite");
  const store = new SqliteArtifactStore(dbPath) as SqliteArtifactStore & { dbPathForTest: string };
  store.dbPathForTest = dbPath;
  store.initialize();
  return store;
}
