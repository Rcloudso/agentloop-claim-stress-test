import { describe, expect, it } from "vitest";
import { expertLensJsonSchema } from "../src/jsonSchemas.js";
import { ExpertLensSchema } from "../src/types.js";
import { OpenAIChatModelClient } from "../src/model/openaiChatModelClient.js";

const validLens = {
  domain: "argumentation",
  expertName: "Stephen Toulmin",
  expertField: "argumentation theory",
  whyThisLens: "It maps claims, grounds, warrants, and rebuttals.",
  bestFor: ["claim structure"],
  blindspots: ["performance style"],
  questioningPrinciple: "Clarify the judging standard first.",
  firstQuestion: "What is the judging standard?",
};

describe("OpenAI-compatible model client", () => {
  it("repairs invalid JSON once", async () => {
    let calls = 0;
    const client = new OpenAIChatModelClient(
      { apiKey: "sk-test", model: "test-model" },
      async () => {
        calls += 1;
        return {
          choices: [
            {
              message: {
                content: calls === 1 ? "not-json" : JSON.stringify(validLens),
              },
            },
          ],
        };
      },
    );

    const result = await client.generateObject({
      stage: "lens_select",
      schemaName: "expert_lens",
      schema: ExpertLensSchema,
      jsonSchema: expertLensJsonSchema,
      messages: [{ role: "user", content: "choose a lens" }],
    });

    expect(result.value).toEqual(validLens);
    expect(result.usedStructuredOutput).toBe(true);
    expect(result.usedRepair).toBe(true);
    expect(calls).toBe(2);
  });

  it("falls back when JSON schema response format is unsupported", async () => {
    let calls = 0;
    const client = new OpenAIChatModelClient(
      { apiKey: "sk-test", model: "test-model" },
      async () => {
        calls += 1;
        if (calls === 1) {
          throw new Error("unsupported response_format");
        }
        return { choices: [{ message: { content: JSON.stringify(validLens) } }] };
      },
    );

    const result = await client.generateObject({
      stage: "lens_select",
      schemaName: "expert_lens",
      schema: ExpertLensSchema,
      jsonSchema: expertLensJsonSchema,
      messages: [{ role: "user", content: "choose a lens" }],
    });

    expect(result.value).toEqual(validLens);
    expect(result.usedStructuredOutput).toBe(false);
    expect(result.usedRepair).toBe(false);
    expect(calls).toBe(2);
  });
});
