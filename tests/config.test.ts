import { describe, expect, it } from "vitest";
import { readModelConfig } from "../src/model/config.js";

describe("model config", () => {
  it("requires an API key", () => {
    expect(() => readModelConfig({ AGENTLOOP_MODEL: "test-model" })).toThrow("AGENTLOOP_API_KEY");
  });

  it("requires a model", () => {
    expect(() => readModelConfig({ AGENTLOOP_API_KEY: "sk-test" })).toThrow("AGENTLOOP_MODEL");
  });

  it("reads OpenAI-compatible endpoint settings from env", () => {
    expect(
      readModelConfig({
        AGENTLOOP_API_KEY: "sk-test",
        AGENTLOOP_MODEL: "model-a",
        AGENTLOOP_BASE_URL: "https://example.test/v1",
      }),
    ).toEqual({
      apiKey: "sk-test",
      model: "model-a",
      baseURL: "https://example.test/v1",
    });
  });
});
