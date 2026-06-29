import { describe, expect, it } from "vitest";
import { expertLensJsonSchema } from "../src/jsonSchemas.js";
import { readModelConfig } from "../src/model/config.js";
import { OpenAIChatModelClient } from "../src/model/openaiChatModelClient.js";
import { ExpertLensSchema } from "../src/types.js";

const runLive = process.env.AGENTLOOP_RUN_LIVE === "1";

describe.skipIf(!runLive)("live OpenAI-compatible endpoint", () => {
  it("runs one minimal structured model call", async () => {
    const client = new OpenAIChatModelClient(readModelConfig());
    const result = await client.generateObject({
      stage: "lens_select",
      schemaName: "expert_lens",
      schema: ExpertLensSchema,
      jsonSchema: expertLensJsonSchema,
      messages: [
        {
          role: "user",
          content:
            "Choose an expert-method lens for stress-testing the claim: homework should be optional.",
        },
      ],
    });

    expect(result.value.expertName.length).toBeGreaterThan(0);
  });
});
