import type {
  AnswerRecord,
  ArgumentMap,
  AttackSet,
  ClarificationState,
  ExpertLens,
  PatchSet,
  CaseRecord,
} from "../types.js";
import type { ChatMessage } from "../model/modelClient.js";
import { caseLanguageText, languageFor } from "../i18n/language.js";

const system = [
  "You are AgentLoop, a local claim stress-test agent.",
  "Do not roleplay as famous people. Use expert methods as analytical lenses.",
  "Be concise, concrete, and adversarial when the stage requires it.",
  "Keep JSON property names exactly as requested.",
].join("\n");

export function lensMessages(record: CaseRecord): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Choose the single best expert-method lens for this claim-stress-test case.",
        "The lens must include why it fits, what it is good for, its blind spots, and the first highest-information clarification question.",
        "Do not imitate the expert's voice.",
        `Scenario: ${record.scenario}`,
        `Claim: ${record.originalClaim}`,
      ].join("\n\n"),
    },
  ];
}

export function clarificationMessages(
  record: CaseRecord,
  lens: ExpertLens,
  previous: ClarificationState,
  answers: AnswerRecord[],
): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Continue the Clarify Loop.",
        "Decide whether one more question is needed before building the argument map.",
        "Ask only one next question if more information is needed.",
        "Stop when the claim, context, audience, success criteria, constraints, and feared failure are clear enough for a first MVP stress test.",
        `Scenario: ${record.scenario}`,
        `Original claim: ${record.originalClaim}`,
        `Expert lens: ${JSON.stringify(lens)}`,
        `Previous clarification state: ${JSON.stringify(previous)}`,
        `Answered questions: ${JSON.stringify(answers)}`,
      ].join("\n\n"),
    },
  ];
}

export function argumentMapMessages(
  record: CaseRecord,
  lens: ExpertLens,
  clarification: ClarificationState,
  answers: AnswerRecord[],
): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Build an argument map for the user's claim.",
        "Use a Toulmin-like structure: claim, definitions, grounds, warrants, backing, qualifiers, and likely vulnerabilities.",
        `Scenario: ${record.scenario}`,
        `Original claim: ${record.originalClaim}`,
        `Expert lens: ${JSON.stringify(lens)}`,
        `Clarification: ${JSON.stringify(clarification)}`,
        `Answers: ${JSON.stringify(answers)}`,
      ].join("\n\n"),
    },
  ];
}

export function attackMessages(
  record: CaseRecord,
  lens: ExpertLens,
  argumentMap: ArgumentMap,
): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Run the RedTeam Loop.",
        "Your goal is to prove the claim wrong using strong scholarly, logical, factual, definitional, causal, and value-conflict attacks.",
        "Do not be polite. Do not patch the claim in this stage.",
        `Scenario: ${record.scenario}`,
        `Original claim: ${record.originalClaim}`,
        `Expert lens: ${JSON.stringify(lens)}`,
        `Argument map: ${JSON.stringify(argumentMap)}`,
      ].join("\n\n"),
    },
  ];
}

export function patchMessages(
  record: CaseRecord,
  argumentMap: ArgumentMap,
  attackSet: AttackSet,
): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Patch the position after the RedTeam attacks.",
        "For each major attack, create a response strategy, boundary revision, talking points, and residual risk.",
        "Do not pretend every attack is solved.",
        `Scenario: ${record.scenario}`,
        `Original claim: ${record.originalClaim}`,
        `Argument map: ${JSON.stringify(argumentMap)}`,
        `Attack set: ${JSON.stringify(attackSet)}`,
      ].join("\n\n"),
    },
  ];
}

export function judgeMessages(
  record: CaseRecord,
  argumentMap: ArgumentMap,
  attackSet: AttackSet,
  patchSet: PatchSet,
): ChatMessage[] {
  const language = languageForCase(record);
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        languageInstruction(language.name),
        "Run a judge/audience pressure test.",
        "Score the patched position, identify judge concerns, produce drills, and give practical advice for the scenario.",
        `Scenario: ${record.scenario}`,
        `Original claim: ${record.originalClaim}`,
        `Argument map: ${JSON.stringify(argumentMap)}`,
        `Attack set: ${JSON.stringify(attackSet)}`,
        `Patch set: ${JSON.stringify(patchSet)}`,
      ].join("\n\n"),
    },
  ];
}

function languageForCase(record: CaseRecord) {
  return languageFor(caseLanguageText(record.originalClaim, record.scenario));
}

function languageInstruction(languageName: string): string {
  return [
    `Target output language: ${languageName}.`,
    `Every human-readable string value in the JSON response must be written in ${languageName}.`,
    "Do not translate JSON property names.",
  ].join(" ");
}
