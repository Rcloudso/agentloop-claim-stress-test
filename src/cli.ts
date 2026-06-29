#!/usr/bin/env node
import { Command } from "commander";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { UserVisibleError } from "./errors.js";
import { caseLanguageText, languageFor, localizeCaseState, localizeStageName } from "./i18n/language.js";
import { LoopEngine } from "./loop/engine.js";
import { readModelConfig } from "./model/config.js";
import { OpenAIChatModelClient } from "./model/openaiChatModelClient.js";
import { renderReport } from "./report.js";
import { SqliteArtifactStore } from "./storage/sqliteStore.js";

const program = new Command();

program
  .name("agentloop")
  .description("Local claim stress-test CLI agent.")
  .option("--db <path>", "SQLite database path", "data/agentloop.sqlite");

program
  .command("start")
  .description("Create a case and ask the first expert-lens clarification question.")
  .option("--claim <claim>", "Original claim to stress-test")
  .option("--scenario <scenario>", "Use scenario, such as debate or product strategy", "debate")
  .action(async (options: { claim?: string; scenario: string }) => {
    await run(async () => {
      const claim = options.claim?.trim() || (await prompt("Claim / 主张: "));
      if (!claim) {
        throw new UserVisibleError("Claim is required.");
      }
      const engine = createEngine();
      const result = await engine.start({ originalClaim: claim, scenario: options.scenario });
      const labels = labelsForCase(result.caseRecord.originalClaim, result.caseRecord.scenario);
      console.log(`${labels.caseId}: ${result.caseRecord.id}`);
      console.log(`${labels.expertLens}: ${result.lens.expertName} (${result.lens.expertField})`);
      console.log(`${labels.whyThisLens}: ${result.lens.whyThisLens}`);
      console.log(`${labels.nextQuestion}: ${result.clarification.nextQuestion}`);
    });
  });

program
  .command("answer")
  .description("Answer the current clarification question.")
  .argument("<caseId>")
  .argument("<answer...>")
  .action(async (caseId: string, answerParts: string[]) => {
    await run(async () => {
      const answer = answerParts.join(" ").trim();
      if (!answer) {
        throw new UserVisibleError("Answer is required.");
      }
      const engine = createEngine();
      const result = await engine.answer(caseId, answer);
      const language = languageFor(caseLanguageText(result.caseRecord.originalClaim, result.caseRecord.scenario));
      const labels = language.labels;
      console.log(`${labels.state}: ${localizeCaseState(result.caseRecord.currentState, language)}`);
      if (result.clarification.needsMoreInfo) {
        console.log(`${labels.nextQuestion}: ${result.clarification.nextQuestion}`);
      } else {
        console.log(labels.clarificationComplete(caseId));
      }
    });
  });

program
  .command("advance")
  .description("Run automatic argument-map, red-team, patch, and judge stages.")
  .argument("<caseId>")
  .action(async (caseId: string) => {
    await run(async () => {
      const engine = createEngine();
      const result = await engine.advance(caseId);
      const language = languageFor(caseLanguageText(result.caseRecord.originalClaim, result.caseRecord.scenario));
      const labels = language.labels;
      console.log(`${labels.state}: ${localizeCaseState(result.caseRecord.currentState, language)}`);
      console.log(
        result.completedStages.length > 0
          ? `${labels.completedStages}: ${result.completedStages.map((stage) => localizeStageName(stage, language)).join(", ")}`
          : labels.noAutomaticStages,
      );
    });
  });

program
  .command("report")
  .description("Render a Markdown report for a case.")
  .argument("<caseId>")
  .option("--out <path>", "Write report to a Markdown file")
  .action(async (caseId: string, options: { out?: string }) => {
    await run(async () => {
      const store = createStore();
      const record = store.getCase(caseId);
      if (!record) {
        throw new UserVisibleError(`Case not found: ${caseId}`);
      }
      const labels = labelsForCase(record.originalClaim, record.scenario);
      const markdown = renderReport(caseId, store);
      if (options.out) {
        mkdirSync(dirname(options.out), { recursive: true });
        writeFileSync(options.out, markdown, "utf8");
        console.log(`${labels.reportWritten}: ${options.out}`);
      } else {
        console.log(markdown);
      }
    });
  });

program
  .command("cases")
  .description("List local cases.")
  .action(async () => {
    await run(async () => {
      const cases = createStore().listCases();
      if (cases.length === 0) {
        console.log("No cases yet.");
        return;
      }
      for (const item of cases) {
        console.log(`${item.id}\t${item.currentState}\t${item.scenario}\t${item.originalClaim}`);
      }
    });
  });

await program.parseAsync(process.argv);

function createStore(): SqliteArtifactStore {
  const options = program.opts<{ db: string }>();
  const store = new SqliteArtifactStore(options.db);
  store.initialize();
  return store;
}

function createEngine(): LoopEngine {
  const config = readModelConfig();
  return new LoopEngine(createStore(), new OpenAIChatModelClient(config));
}

async function prompt(label: string): Promise<string> {
  const rl = createInterface({ input, output });
  try {
    return (await rl.question(label)).trim();
  } finally {
    rl.close();
  }
}

async function run(fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    if (error instanceof UserVisibleError) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

function labelsForCase(originalClaim: string, scenario: string) {
  return languageFor(caseLanguageText(originalClaim, scenario)).labels;
}
