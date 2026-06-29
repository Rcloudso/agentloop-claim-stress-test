import { UserVisibleError } from "../errors.js";

export type ModelConfig = {
  apiKey: string;
  model: string;
  baseURL?: string;
};

export function readModelConfig(env: NodeJS.ProcessEnv = process.env): ModelConfig {
  const apiKey = env.AGENTLOOP_API_KEY?.trim();
  const model = env.AGENTLOOP_MODEL?.trim();
  const baseURL = env.AGENTLOOP_BASE_URL?.trim();

  if (!apiKey) {
    throw new UserVisibleError("Missing AGENTLOOP_API_KEY. Set it in your local environment.");
  }

  if (!model) {
    throw new UserVisibleError("Missing AGENTLOOP_MODEL. Set it in your local environment.");
  }

  return {
    apiKey,
    model,
    ...(baseURL ? { baseURL } : {}),
  };
}
