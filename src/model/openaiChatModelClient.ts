import OpenAI from "openai";
import { UserVisibleError } from "../errors.js";
import { parseJsonObject, sanitizeErrorMessage } from "./json.js";
import type {
  ChatMessage,
  GenerateObjectInput,
  GenerateObjectResult,
  ModelClient,
} from "./modelClient.js";
import type { ModelConfig } from "./config.js";

type ChatCompletionCreate = (params: Record<string, unknown>) => Promise<{
  choices?: Array<{ message?: { content?: string | null } }>;
}>;

export class OpenAIChatModelClient implements ModelClient {
  private readonly createCompletion: ChatCompletionCreate;

  constructor(
    private readonly config: ModelConfig,
    createCompletion?: ChatCompletionCreate,
  ) {
    if (createCompletion) {
      this.createCompletion = createCompletion;
      return;
    }

    const client = new OpenAI({
      apiKey: config.apiKey,
      ...(config.baseURL ? { baseURL: config.baseURL } : {}),
    });
    this.createCompletion = (params) => client.chat.completions.create(params as never);
  }

  async generateObject<T>(input: GenerateObjectInput<T>): Promise<GenerateObjectResult<T>> {
    let raw: string;

    try {
      raw = await this.call(input.messages, input, true);
    } catch {
      return this.generatePlain(input);
    }

    try {
      return {
        value: this.parseAndValidate(raw, input),
        usedStructuredOutput: true,
        usedRepair: false,
      };
    } catch (error) {
      return {
        value: await this.repair(raw, input, error),
        usedStructuredOutput: true,
        usedRepair: true,
      };
    }
  }

  private async generatePlain<T>(input: GenerateObjectInput<T>): Promise<GenerateObjectResult<T>> {
    const messages = withJsonInstruction(input.messages, input.jsonSchema);
    const raw = await this.call(messages, input, false);

    try {
      return {
        value: this.parseAndValidate(raw, input),
        usedStructuredOutput: false,
        usedRepair: false,
      };
    } catch (error) {
      return {
        value: await this.repair(raw, input, error),
        usedStructuredOutput: false,
        usedRepair: true,
      };
    }
  }

  private async repair<T>(
    invalidOutput: string,
    input: GenerateObjectInput<T>,
    validationError: unknown,
  ): Promise<T> {
    const messages: ChatMessage[] = [
      {
        role: "system",
        content:
          "You repair invalid JSON outputs. Return only one valid JSON object. Do not add Markdown.",
      },
      {
        role: "user",
        content: [
          `Target JSON Schema:\n${JSON.stringify(input.jsonSchema)}`,
          `Invalid output:\n${invalidOutput}`,
          `Validation error:\n${sanitizeErrorMessage(validationError)}`,
        ].join("\n\n"),
      },
    ];
    const raw = await this.call(messages, input, false);
    return this.parseAndValidate(raw, input);
  }

  private async call<T>(
    messages: ChatMessage[],
    input: GenerateObjectInput<T>,
    structured: boolean,
  ): Promise<string> {
    try {
      const params: Record<string, unknown> = {
        model: this.config.model,
        messages,
        temperature: 0.2,
      };

      if (structured) {
        params.response_format = {
          type: "json_schema",
          json_schema: {
            name: input.schemaName,
            strict: true,
            schema: input.jsonSchema,
          },
        };
      }

      const completion = await this.createCompletion(params);
      const content = completion.choices?.[0]?.message?.content;
      if (!content) {
        throw new UserVisibleError("Model returned an empty response.");
      }
      return content;
    } catch (error) {
      throw new UserVisibleError(`Model call failed: ${sanitizeErrorMessage(error)}`);
    }
  }

  private parseAndValidate<T>(raw: string, input: GenerateObjectInput<T>): T {
    const parsed = parseJsonObject(raw);
    const result = input.schema.safeParse(parsed);
    if (!result.success) {
      throw new UserVisibleError(result.error.message);
    }
    return result.data;
  }
}

function withJsonInstruction(messages: ChatMessage[], jsonSchema: Record<string, unknown>): ChatMessage[] {
  return [
    ...messages,
    {
      role: "user",
      content:
        "Return only one valid JSON object matching this JSON Schema. Do not add Markdown or commentary.\n" +
        JSON.stringify(jsonSchema),
    },
  ];
}
