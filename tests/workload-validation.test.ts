import { describe, expect, it } from "vitest";
import {
  PROVIDERS,
  getDefaultModelForProvider,
  getModelsForProvider,
  isValidProviderModelPair,
} from "@/lib/pricing/models";
import {
  WorkloadFormSchema,
  WorkloadLineSchema,
  createDefaultWorkloadLine,
} from "@/lib/validations/workload";

describe("Centralized Model Catalog", () => {
  it("includes all six required providers with at least one model each", () => {
    const providerIds = PROVIDERS.map((p) => p.id);
    expect(providerIds).toEqual([
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ]);

    for (const provider of PROVIDERS) {
      const models = getModelsForProvider(provider.id);
      expect(models.length).toBeGreaterThan(0);
      expect(getDefaultModelForProvider(provider.id)).toBe(models[0]?.id);
    }
  });

  it("validates provider-model pairs accurately", () => {
    expect(isValidProviderModelPair("openai", "gpt-4o")).toBe(true);
    expect(isValidProviderModelPair("anthropic", "gpt-4o")).toBe(false);
    expect(isValidProviderModelPair("google", "gemini-2.5-flash")).toBe(true);
  });
});

describe("Workload Zod Validation", () => {
  it("accepts a valid default workload line", () => {
    const line = createDefaultWorkloadLine(1);
    const parsed = WorkloadFormSchema.safeParse({ lines: [line] });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty workload lines array", () => {
    const parsed = WorkloadFormSchema.safeParse({ lines: [] });
    expect(parsed.success).toBe(false);
  });

  it("rejects mismatched provider and model", () => {
    const line = {
      ...createDefaultWorkloadLine(1),
      provider: "anthropic" as const,
      model: "gpt-4o",
    };
    const parsed = WorkloadLineSchema.safeParse(line);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.path[0] === "model")).toBe(true);
    }
  });

  it("rejects out-of-range percentages and non-positive token counts", () => {
    const line = {
      ...createDefaultWorkloadLine(1),
      monthlyRequests: 0,
      avgInputTokens: -10,
      repeatedPrefixPct: 120,
      batchablePct: -5,
    };
    const parsed = WorkloadLineSchema.safeParse(line);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errorFields = parsed.error.issues.map((i) => i.path[0]);
      expect(errorFields).toContain("monthlyRequests");
      expect(errorFields).toContain("avgInputTokens");
      expect(errorFields).toContain("repeatedPrefixPct");
      expect(errorFields).toContain("batchablePct");
    }
  });
});
