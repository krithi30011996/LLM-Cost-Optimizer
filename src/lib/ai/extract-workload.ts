import { GoogleGenAI } from "@google/genai";
import { recordActualAiUsage } from "@/lib/ai/budget";
import {
  buildWorkloadExtractionSystemPrompt,
  buildWorkloadExtractionUserPrompt,
} from "@/lib/ai/prompt";
import {
  AiExtractionResponseSchema,
  type AiExtractionResponse,
} from "@/lib/validations/ai-intake";

if (typeof window !== "undefined") {
  throw new Error("extract-workload.ts must only be used on the server.");
}

export type AiExtractionErrorCode =
  | "AI_NOT_CONFIGURED"
  | "RATE_LIMITED"
  | "BUDGET_EXHAUSTED"
  | "TIMEOUT"
  | "INVALID_JSON"
  | "SCHEMA_VALIDATION_ERROR"
  | "PROVIDER_ERROR";

export class AiExtractionError extends Error {
  readonly code: AiExtractionErrorCode;
  readonly statusCode: number;

  constructor(
    code: AiExtractionErrorCode,
    message: string,
    statusCode: number
  ) {
    super(message);
    this.name = "AiExtractionError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface GeminiClientLike {
  generateJson(params: {
    model: string;
    systemPrompt: string;
    userPrompt: string;
    timeoutMs: number;
  }): Promise<{
    text: string;
    inputTokens?: number;
    outputTokens?: number;
  }>;
}

const DEFAULT_TIMEOUT_MS = 15_000;

function createDefaultGeminiClient(apiKey: string): GeminiClientLike {
  const ai = new GoogleGenAI({ apiKey });

  return {
    async generateJson({ model, systemPrompt, userPrompt, timeoutMs }) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents: userPrompt,
            config: {
              systemInstruction: systemPrompt,
              responseMimeType: "application/json",
              temperature: 0.1,
              maxOutputTokens: 2048,
              abortSignal: controller.signal,
            },
          }),
          new Promise<never>((_, reject) => {
            controller.signal.addEventListener("abort", () => {
              reject(
                new AiExtractionError(
                  "TIMEOUT",
                  "AI extraction timed out. Please try again or use the manual form.",
                  504
                )
              );
            });
          }),
        ]);

        return {
          text: response.text ?? "",
          inputTokens: response.usageMetadata?.promptTokenCount,
          outputTokens: response.usageMetadata?.candidatesTokenCount,
        };
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}

export async function extractWorkloadWithGemini(options: {
  description: string;
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  client?: GeminiClientLike;
}): Promise<AiExtractionResponse> {
  const model = options.model ?? "gemini-3.5-flash-lite";
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let client = options.client;
  if (!client) {
    if (!options.apiKey) {
      throw new AiExtractionError(
        "AI_NOT_CONFIGURED",
        "AI workload extraction is not configured on the server. Please use the manual workload form below.",
        503
      );
    }
    client = createDefaultGeminiClient(options.apiKey);
  }

  let rawResult: { text: string; inputTokens?: number; outputTokens?: number };
  try {
    rawResult = await client.generateJson({
      model,
      systemPrompt: buildWorkloadExtractionSystemPrompt(),
      userPrompt: buildWorkloadExtractionUserPrompt(options.description),
      timeoutMs,
    });
  } catch (err) {
    if (err instanceof AiExtractionError) {
      throw err;
    }
    throw new AiExtractionError(
      "PROVIDER_ERROR",
      "The AI extraction service is temporarily unavailable. You can continue with the manual workload form.",
      502
    );
  }

  if (
    typeof rawResult.inputTokens === "number" ||
    typeof rawResult.outputTokens === "number"
  ) {
    recordActualAiUsage(
      model,
      rawResult.inputTokens ?? 0,
      rawResult.outputTokens ?? 0
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawResult.text);
  } catch {
    throw new AiExtractionError(
      "INVALID_JSON",
      "AI returned malformed JSON. Please retry or enter your workloads manually.",
      422
    );
  }

  const validated = AiExtractionResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    throw new AiExtractionError(
      "SCHEMA_VALIDATION_ERROR",
      firstIssue
        ? `AI output failed validation: ${firstIssue.message}`
        : "AI output failed schema validation.",
      422
    );
  }

  return validated.data;
}
