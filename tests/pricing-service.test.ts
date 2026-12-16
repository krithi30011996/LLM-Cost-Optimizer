import { describe, expect, it } from "vitest";
import { MODEL_PRICING_CATALOG, PROVIDERS } from "@/lib/pricing/data";
import {
  getAllProviders,
  getAvailableBatchPricing,
  getAvailableCachingPricing,
  getModelById,
  getModelPricing,
  getModelsByProvider,
} from "@/lib/pricing/index";
import { ModelPricingSchema, ProviderSchema } from "@/lib/pricing/schemas";

describe("Pricing Catalog Schema Validation", () => {
  it("validates every provider against ProviderSchema", () => {
    for (const provider of PROVIDERS) {
      const parsed = ProviderSchema.safeParse(provider);
      expect(parsed.success).toBe(true);
    }
  });

  it("validates every model entry against ModelPricingSchema", () => {
    for (const model of MODEL_PRICING_CATALOG) {
      const parsed = ModelPricingSchema.safeParse(model);
      expect(parsed.success).toBe(true);
    }
  });

  it("ensures every model ID is unique", () => {
    const ids = MODEL_PRICING_CATALOG.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Pricing Service Lookups", () => {
  it("getAllProviders returns all 6 supported providers", () => {
    const providers = getAllProviders();
    expect(providers).toHaveLength(6);
    expect(providers.map((p) => p.id)).toEqual([
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ]);
  });

  it("getModelsByProvider returns models for each provider", () => {
    expect(getModelsByProvider("openai").length).toBe(3);
    expect(getModelsByProvider("anthropic").length).toBe(3);
    expect(getModelsByProvider("google").length).toBe(3);
    expect(getModelsByProvider("mistral").length).toBe(3);
    expect(getModelsByProvider("deepseek").length).toBe(2);
    expect(getModelsByProvider("groq").length).toBe(3);
  });

  it("getModelById and getModelPricing return verified rates or null/undefined", () => {
    const gpt4o = getModelById("gpt-4o");
    expect(gpt4o?.name).toBe("GPT-4o");

    const pricing = getModelPricing("claude-sonnet-5-5");
    expect(pricing).toEqual({
      id: "claude-sonnet-5-5",
      provider: "anthropic",
      inputPricePer1M: 2.0,
      outputPricePer1M: 10.0,
      lastVerifiedDate: "2026-12-16",
      officialPricingUrl: "https://www.anthropic.com/pricing",
    });

    expect(getModelById("non-existent-model")).toBeUndefined();
    expect(getModelPricing("non-existent-model")).toBeNull();
  });

  it("getAvailableCachingPricing distinguishes unsupported vs zero-cost cache writes", () => {
    // OpenAI: supported with $0 cache write
    const openaiCache = getAvailableCachingPricing("gpt-4o");
    expect(openaiCache).toEqual({
      supported: true,
      cacheReadPricePer1M: 1.25,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "Automatic prefix caching (50% off input); no write surcharge.",
    });

    // Anthropic: supported with paid 5m and 1h cache writes
    const anthropicCache = getAvailableCachingPricing("claude-opus-5-5");
    expect(anthropicCache?.supported).toBe(true);
    if (anthropicCache?.supported) {
      expect(anthropicCache.cacheWrite5mPricePer1M).toBe(5.0);
      expect(anthropicCache.cacheWrite1hPricePer1M).toBe(8.0);
    }

    // Groq: unsupported
    expect(getAvailableCachingPricing("llama-3.3-70b-versatile")).toEqual({
      supported: false,
    });

    // Unknown model
    expect(getAvailableCachingPricing("unknown")).toBeNull();
  });

  it("getAvailableBatchPricing returns batch details or supported: false", () => {
    const geminiBatch = getAvailableBatchPricing("gemini-2.5-flash");
    expect(geminiBatch).toEqual({
      supported: true,
      inputPricePer1M: 0.15,
      outputPricePer1M: 1.25,
      discountPercent: 50,
      windowHours: 24,
    });

    expect(getAvailableBatchPricing("deepseek-v4-pro")).toEqual({
      supported: false,
    });

    expect(getAvailableBatchPricing("unknown")).toBeNull();
  });
});
