import { UserVisibleError } from "./errors.js";
import { caseLanguageText, languageFor, localizeCaseState } from "./i18n/language.js";
import type { ArtifactStore } from "./storage/artifactStore.js";
import {
  ArgumentMapSchema,
  AttackSetSchema,
  ClarificationStateSchema,
  ExpertLensSchema,
  JudgeTestSchema,
  PatchSetSchema,
} from "./types.js";

export function renderReport(caseId: string, store: ArtifactStore): string {
  const record = store.getCase(caseId);
  if (!record) {
    throw new UserVisibleError(`Case not found: ${caseId}`);
  }

  const lens = store.getArtifact(caseId, "expert_lens", ExpertLensSchema);
  const clarification = store.getArtifact(caseId, "clarification", ClarificationStateSchema);
  const argumentMap = store.getArtifact(caseId, "argument_map", ArgumentMapSchema);
  const attackSet = store.getArtifact(caseId, "attack_set", AttackSetSchema);
  const patchSet = store.getArtifact(caseId, "patch_set", PatchSetSchema);
  const judgeTest = store.getArtifact(caseId, "judge_test", JudgeTestSchema);
  const answers = store.listAnswers(caseId);
  const language = languageFor(caseLanguageText(record.originalClaim, record.scenario));
  const labels = language.labels;

  const lines: string[] = [
    `# ${labels.reportTitle}`,
    "",
    `- ${labels.caseId}: ${record.id}`,
    `- ${labels.scenario}: ${record.scenario}`,
    `- ${labels.state}: ${localizeCaseState(record.currentState, language)}`,
    `- ${labels.originalClaim}: ${record.originalClaim}`,
    "",
  ];

  if (lens) {
    lines.push(
      `## ${labels.expertLens}`,
      "",
      `- ${labels.domain}: ${lens.domain}`,
      `- ${labels.expert}: ${lens.expertName} (${lens.expertField})`,
      `- ${labels.whyThisLens}: ${lens.whyThisLens}`,
      `- ${labels.questioningPrinciple}: ${lens.questioningPrinciple}`,
      `- ${labels.blindspots}: ${formatList(lens.blindspots, labels.none)}`,
      "",
    );
  }

  if (clarification) {
    lines.push(
      `## ${labels.clarification}`,
      "",
      `- ${labels.knownFacts}: ${formatList(clarification.knownFacts, labels.none)}`,
      `- ${labels.missingInfo}: ${formatList(clarification.missingInfo, labels.none)}`,
      `- ${labels.readySummary}: ${clarification.readySummary || labels.notReadyYet}`,
      "",
    );
  }

  if (answers.length > 0) {
    lines.push(`## ${labels.clarificationTurns}`, "");
    for (const answer of answers) {
      lines.push(`- ${labels.question}: ${answer.question}`, `  ${labels.answer}: ${answer.answer}`);
    }
    lines.push("");
  }

  if (argumentMap) {
    lines.push(
      `## ${labels.argumentMap}`,
      "",
      `- ${labels.claim}: ${argumentMap.claim}`,
      `- ${labels.definitions}: ${formatList(argumentMap.definitions, labels.none)}`,
      `- ${labels.grounds}: ${formatList(argumentMap.grounds, labels.none)}`,
      `- ${labels.warrants}: ${formatList(argumentMap.warrants, labels.none)}`,
      `- ${labels.backing}: ${formatList(argumentMap.backing, labels.none)}`,
      `- ${labels.qualifiers}: ${formatList(argumentMap.qualifiers, labels.none)}`,
      `- ${labels.likelyVulnerabilities}: ${formatList(argumentMap.likelyVulnerabilities, labels.none)}`,
      "",
    );
  }

  if (attackSet) {
    lines.push(`## ${labels.redTeamAttacks}`, "", `${labels.strongestAttack}: ${attackSet.strongestAttack}`, "");
    for (const attack of attackSet.attacks) {
      lines.push(
        `### ${attack.title}`,
        "",
        `- ${labels.type}: ${attack.attackType}`,
        `- ${labels.severity}: ${attack.severity}`,
        `- ${labels.argument}: ${attack.argument}`,
        `- ${labels.followUpQuestions}: ${formatList(attack.likelyFollowUpQuestions, labels.none)}`,
        "",
      );
    }
  }

  if (patchSet) {
    lines.push(`## ${labels.patchSet}`, "", `${labels.patchedPosition}: ${patchSet.patchedPosition}`, "");
    for (const patch of patchSet.patches) {
      lines.push(
        `### ${patch.attackTitle}`,
        "",
        `- ${labels.responseStrategy}: ${patch.responseStrategy}`,
        `- ${labels.revisedBoundary}: ${patch.revisedClaimOrBoundary}`,
        `- ${labels.talkingPoints}: ${formatList(patch.talkingPoints, labels.none)}`,
        `- ${labels.residualRisk}: ${patch.residualRisk}`,
        "",
      );
    }
    lines.push(`${labels.remainingRisks}: ${formatList(patchSet.remainingRisks, labels.none)}`, "");
  }

  if (judgeTest) {
    lines.push(
      `## ${labels.judgeTest}`,
      "",
      `- ${labels.score}: ${judgeTest.scoreOutOf100}/100`,
      `- ${labels.likelyConcerns}: ${formatList(judgeTest.likelyJudgeConcerns, labels.none)}`,
      `- ${labels.bestOpeningFrame}: ${judgeTest.bestOpeningFrame}`,
      `- ${labels.crossExaminationDrills}: ${formatList(judgeTest.crossExaminationDrills, labels.none)}`,
      `- ${labels.finalAdvice}: ${judgeTest.finalAdvice}`,
      "",
    );
  }

  return lines.join("\n");
}

function formatList(items: string[], noneLabel: string): string {
  return items.length > 0 ? items.join("; ") : noneLabel;
}
