import type { z } from "zod";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type GenerateObjectInput<T> = {
  stage: string;
  schemaName: string;
  schema: z.ZodSchema<T>;
  jsonSchema: Record<string, unknown>;
  messages: ChatMessage[];
};

export type GenerateObjectResult<T> = {
  value: T;
  usedStructuredOutput: boolean;
  usedRepair: boolean;
};

export interface ModelClient {
  generateObject<T>(input: GenerateObjectInput<T>): Promise<GenerateObjectResult<T>>;
}
