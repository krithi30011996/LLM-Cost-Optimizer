import { z } from "zod";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];

export const MODEL_TIERS = ["flagship", "mid-tier", "economy"] as const;
export type ModelTier = (typeof MODEL_TIERS)[number];

export const ProviderSchema = z.object({
  id: z.enum(PROVIDER_IDS),
  name: z.string().min(1),
  description: z.string().min(1),
  officialPricingUrl: z.string().url(),
});

export type ProviderOption = z.infer<typeof ProviderSchema>;

/**
 * Distinguishes unsupported caching from zero-cost cache writes (e.g. OpenAI
 * automatic caching has $0 cache-write surcharge, whereas Anthropic bills
 * 1.25x/2.0x on cache writes, and Groq does not support prompt caching).
 */
export const CachingPricingSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(false),
  }),
  z.object({
    supported: z.literal(true),
    cacheReadPricePer1M: z.number().nonnegative(),
    cacheWrite5mPricePer1M: z.number().nonnegative().nullable(),
    cacheWrite1hPricePer1M: z.number().nonnegative().nullable(),
    notes: z.string().optional(),
  }),
]);

export type CachingPricing = z.infer<typeof CachingPricingSchema>;

/**
 * Distinguishes unsupported batch APIs from supported batch tiers.
 */
export const BatchPricingSchema = z.discriminatedUnion("supported", [
  z.object({
    supported: z.literal(false),
  }),
  z.object({
    supported: z.literal(true),
    inputPricePer1M: z.number().nonnegative(),
    outputPricePer1M: z.number().nonnegative(),
    discountPercent: z.number().min(0).max(100),
    windowHours: z.number().positive(),
    notes: z.string().optional(),
  }),
]);

export type BatchPricing = z.infer<typeof BatchPricingSchema>;

export const QualityTierMetadataSchema = z.object({
  tier: z.enum(MODEL_TIERS),
  reasoningCapable: z.boolean(),
  bestForTasks: z.array(z.string()).min(1),
  benchmarkNotes: z.string().min(1),
});

export type QualityTierMetadata = z.infer<typeof QualityTierMetadataSchema>;

export const ModelPricingSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  provider: z.enum(PROVIDER_IDS),
  contextWindow: z.number().int().positive(),
  inputPricePer1M: z.number().nonnegative(),
  outputPricePer1M: z.number().nonnegative(),
  caching: CachingPricingSchema,
  batch: BatchPricingSchema,
  quality: QualityTierMetadataSchema,
  officialPricingUrl: z.string().url(),
  lastVerifiedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use ISO date format YYYY-MM-DD"),
  pricingNotes: z.string().optional(),
});

export type ModelPricingEntry = z.infer<typeof ModelPricingSchema>;
