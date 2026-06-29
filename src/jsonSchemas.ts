export const expertLensJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "domain",
    "expertName",
    "expertField",
    "whyThisLens",
    "bestFor",
    "blindspots",
    "questioningPrinciple",
    "firstQuestion",
  ],
  properties: {
    domain: { type: "string" },
    expertName: { type: "string" },
    expertField: { type: "string" },
    whyThisLens: { type: "string" },
    bestFor: { type: "array", items: { type: "string" } },
    blindspots: { type: "array", items: { type: "string" } },
    questioningPrinciple: { type: "string" },
    firstQuestion: { type: "string" },
  },
} as const;

export const clarificationJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["knownFacts", "missingInfo", "needsMoreInfo", "nextQuestion", "readySummary"],
  properties: {
    knownFacts: { type: "array", items: { type: "string" } },
    missingInfo: { type: "array", items: { type: "string" } },
    needsMoreInfo: { type: "boolean" },
    nextQuestion: { anyOf: [{ type: "string" }, { type: "null" }] },
    readySummary: { type: "string" },
  },
} as const;

export const argumentMapJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "claim",
    "definitions",
    "grounds",
    "warrants",
    "backing",
    "qualifiers",
    "likelyVulnerabilities",
  ],
  properties: {
    claim: { type: "string" },
    definitions: { type: "array", items: { type: "string" } },
    grounds: { type: "array", items: { type: "string" } },
    warrants: { type: "array", items: { type: "string" } },
    backing: { type: "array", items: { type: "string" } },
    qualifiers: { type: "array", items: { type: "string" } },
    likelyVulnerabilities: { type: "array", items: { type: "string" } },
  },
} as const;

export const attackSetJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["attacks", "strongestAttack"],
  properties: {
    attacks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "attackType", "argument", "severity", "likelyFollowUpQuestions"],
        properties: {
          title: { type: "string" },
          attackType: { type: "string" },
          argument: { type: "string" },
          severity: { type: "string" },
          likelyFollowUpQuestions: { type: "array", items: { type: "string" } },
        },
      },
    },
    strongestAttack: { type: "string" },
  },
} as const;

export const patchSetJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["patchedPosition", "patches", "remainingRisks"],
  properties: {
    patchedPosition: { type: "string" },
    patches: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "attackTitle",
          "responseStrategy",
          "revisedClaimOrBoundary",
          "talkingPoints",
          "residualRisk",
        ],
        properties: {
          attackTitle: { type: "string" },
          responseStrategy: { type: "string" },
          revisedClaimOrBoundary: { type: "string" },
          talkingPoints: { type: "array", items: { type: "string" } },
          residualRisk: { type: "string" },
        },
      },
    },
    remainingRisks: { type: "array", items: { type: "string" } },
  },
} as const;

export const judgeTestJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "scoreOutOf100",
    "likelyJudgeConcerns",
    "bestOpeningFrame",
    "crossExaminationDrills",
    "finalAdvice",
  ],
  properties: {
    scoreOutOf100: { type: "number" },
    likelyJudgeConcerns: { type: "array", items: { type: "string" } },
    bestOpeningFrame: { type: "string" },
    crossExaminationDrills: { type: "array", items: { type: "string" } },
    finalAdvice: { type: "string" },
  },
} as const;
