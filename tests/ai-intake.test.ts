// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import {
  getDailyAiBudgetStatus,
  recordActualAiUsage,
  reserveDailyAiBudget,
  resetDailyBudgetForTests,
} from "@/lib/ai/budget";
import {
  AiExtractionError,
  extractWorkloadWithGemini,
  type GeminiClientLike,
} from "@/lib/ai/extract-workload";
import {
  checkAiRateLimit,
  resetRateLimiterForTests,
} from "@/lib/ai/rate-limit";

function createMockClient(
  handler: () => Promise<{
    text: string;
    inputTokens?: number;
    outputTokens?: number;
  }>
): GeminiClientLike {
  return {
    generateJson: handler,
  };
}

describe("AI Workload Extraction (Server)", () => {
  beforeEach(() => {
    resetDailyBudgetForTests();
    resetRateLimiterForTests();
  });

  it("extracts a valid single workload", async () => {
    const mockClient = createMockClient(async () => ({
      text: JSON.stringify({
        summary: "Customer support chatbot on GPT-4o",
        workloads: [
          {
            label: "Customer support chatbot",
            provider: "openai",
            model: "gpt-4o",
            monthlyRequests: 40000,
            avgInputTokens: 3000,
            avgOutputTokens: 500,
            taskType: "chat",
            qualityRequirement: "frontier",
            repeatedPrefixPct: 25,
            batchablePct: 0,
            inferredFields: ["provider", "model", "qualityRequirement"],
            uncertainFields: [],
          },
        ],
      }),
      inputTokens: 500,
      outputTokens: 150,
    }));

    const result = await extractWorkloadWithGemini({
      description:
        "We run a customer support chatbot using GPT-4-class models with 40,000 conversations monthly.",
      client: mockClient,
    });

    expect(result.workloads).toHaveLength(1);
    expect(result.workloads[0]?.model).toBe("gpt-4o");
    expect(result.workloads[0]?.inferredFields).toContain("model");
  });

  it("extracts multiple workloads and preserves null for missing token counts", async () => {
    const mockClient = createMockClient(async () => ({
      text: JSON.stringify({
        summary: "Support chatbot and nightly ticket classification",
        workloads: [
          {
            label: "Customer support chatbot",
            provider: "openai",
            model: "gpt-4o",
            monthlyRequests: 40000,
            avgInputTokens: 3000,
            avgOutputTokens: 500,
            taskType: "chat",
            qualityRequirement: "frontier",
            repeatedPrefixPct: null,
            batchablePct: 0,
            inferredFields: ["provider", "model"],
            uncertainFields: [
              {
                field: "repeatedPrefixPct",
                reason: "Repeated system prompt percentage was not stated.",
              },
            ],
          },
          {
            label: "Nightly ticket classification",
            provider: "openai",
            model: "gpt-4o-mini",
            monthlyRequests: 200000,
            avgInputTokens: null,
            avgOutputTokens: null,
            taskType: "classification_extraction",
            qualityRequirement: "cheapest",
            repeatedPrefixPct: null,
            batchablePct: 100,
            inferredFields: ["provider", "model", "taskType", "batchablePct"],
            uncertainFields: [
              {
                field: "avgInputTokens",
                reason: "Ticket input token length was not provided.",
              },
              {
                field: "avgOutputTokens",
                reason: "Classification output length was not provided.",
              },
            ],
          },
        ],
      }),
    }));

    const result = await extractWorkloadWithGemini({
      description:
        "We run a customer support chatbot using GPT-4-class models. We process around 40,000 conversations monthly. Each request has approximately 3,000 input tokens and 500 output tokens. We also run a nightly ticket classification job handling 200,000 tickets.",
      client: mockClient,
    });

    expect(result.workloads).toHaveLength(2);
    expect(result.workloads[1]?.avgInputTokens).toBeNull();
    expect(result.workloads[1]?.avgOutputTokens).toBeNull();
    expect(result.workloads[1]?.uncertainFields).toHaveLength(2);
  });

  it("rejects invalid JSON from Gemini", async () => {
    const mockClient = createMockClient(async () => ({
      text: "{ invalid json",
    }));

    await expect(
      extractWorkloadWithGemini({
        description: "Support chatbot with 10,000 monthly requests",
        client: mockClient,
      })
    ).rejects.toMatchObject({
      code: "INVALID_JSON",
      statusCode: 422,
    });
  });

  it("rejects invalid model IDs not in the pricing catalog", async () => {
    const mockClient = createMockClient(async () => ({
      text: JSON.stringify({
        workloads: [
          {
            label: "Test",
            provider: "openai",
            model: "gpt-99-nonexistent",
            monthlyRequests: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixPct: 0,
            batchablePct: 0,
            inferredFields: [],
            uncertainFields: [],
          },
        ],
      }),
    }));

    await expect(
      extractWorkloadWithGemini({
        description: "Test workload with 1,000 monthly requests",
        client: mockClient,
      })
    ).rejects.toMatchObject({
      code: "SCHEMA_VALIDATION_ERROR",
      statusCode: 422,
    });
  });

  it("handles AI provider failures and timeouts gracefully", async () => {
    const failingClient = createMockClient(async () => {
      throw new Error("503 Service Unavailable");
    });

    await expect(
      extractWorkloadWithGemini({
        description: "Support chatbot with 10,000 monthly requests",
        client: failingClient,
      })
    ).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
      statusCode: 502,
    });

    const timeoutClient = createMockClient(async () => {
      throw new AiExtractionError("TIMEOUT", "Timed out", 504);
    });

    await expect(
      extractWorkloadWithGemini({
        description: "Support chatbot with 10,000 monthly requests",
        client: timeoutClient,
      })
    ).rejects.toMatchObject({
      code: "TIMEOUT",
      statusCode: 504,
    });
  });

  it("enforces server-side rate limits and daily AI budget", () => {
    // Rate limit: allow 2, block 3rd
    expect(checkAiRateLimit("1.2.3.4", 2, 1000).allowed).toBe(true);
    expect(checkAiRateLimit("1.2.3.4", 2, 2000).allowed).toBe(true);
    const blocked = checkAiRateLimit("1.2.3.4", 2, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Budget: limit $0.02 allows 1 reservation ($0.015), blocks 2nd
    expect(reserveDailyAiBudget(0.02).allowed).toBe(true);
    expect(reserveDailyAiBudget(0.02).allowed).toBe(false);

    // Reconcile actual low usage and verify status
    recordActualAiUsage("gemini-2.5-flash", 1000, 500);
    const status = getDailyAiBudgetStatus(0.02);
    expect(status.spentUsd).toBeLessThan(0.02);
  });
});
