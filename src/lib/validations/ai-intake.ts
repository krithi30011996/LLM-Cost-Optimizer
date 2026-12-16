import { z } from "zod";
import { PROVIDER_IDS, isValidProviderModelPair } from "@/lib/pricing/models";
import {
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
} from "@/lib/validations/workload";

export const AI_INTAKE_MIN_CHARS = 10;
export const AI_INTAKE_MAX_CHARS = 4000;

export const AiIntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(
      AI_INTAKE_MIN_CHARS,
      `Please describe your workload in at least ${AI_INTAKE_MIN_CHARS} characters`
    )
    .max(
      AI_INTAKE_MAX_CHARS,
      `Description cannot exceed ${AI_INTAKE_MAX_CHARS.toLocaleString()} characters`
    ),
});

export type AiIntakeRequest = z.infer<typeof AiIntakeRequestSchema>;

export const WORKLOAD_FIELD_NAMES = [
  "provider",
  "model",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchablePct",
] as const;

export type WorkloadFieldName = (typeof WORKLOAD_FIELD_NAMES)[number];

const TASK_TYPE_VALUES = TASK_TYPE_OPTIONS.map((t) => t.value) as [
  (typeof TASK_TYPE_OPTIONS)[number]["value"],
  ...(typeof TASK_TYPE_OPTIONS)[number]["value"][],
];

const QUALITY_VALUES = QUALITY_REQUIREMENT_OPTIONS.map((q) => q.value) as [
  (typeof QUALITY_REQUIREMENT_OPTIONS)[number]["value"],
  ...(typeof QUALITY_REQUIREMENT_OPTIONS)[number]["value"][],
];

export const UncertainFieldSchema = z.object({
  field: z.enum(WORKLOAD_FIELD_NAMES),
  reason: z.string().min(1),
});

export type UncertainField = z.infer<typeof UncertainFieldSchema>;

/**
 * Schema for each workload line returned by Gemini.
 * Missing numeric values MUST be null rather than silently invented.
 * Invalid provider/model pairs are rejected via superRefine.
 */
export const AiExtractedWorkloadLineSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    provider: z.enum(PROVIDER_IDS),
    model: z.string().min(1),
    monthlyRequests: z.number().int().min(1).max(10_000_000_000).nullable(),
    avgInputTokens: z.number().int().min(1).max(2_000_000).nullable(),
    avgOutputTokens: z.number().int().min(1).max(1_000_000).nullable(),
    taskType: z.enum(TASK_TYPE_VALUES),
    qualityRequirement: z.enum(QUALITY_VALUES),
    repeatedPrefixPct: z.number().min(0).max(100).nullable(),
    batchablePct: z.number().min(0).max(100).nullable(),
    inferredFields: z.array(z.enum(WORKLOAD_FIELD_NAMES)).default([]),
    uncertainFields: z.array(UncertainFieldSchema).default([]),
  })
  .superRefine((data, ctx) => {
    if (!isValidProviderModelPair(data.provider, data.model)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["model"],
        message: `Invalid model ID "${data.model}" for provider "${data.provider}"`,
      });
    }
  });

export type AiExtractedWorkloadLine = z.infer<
  typeof AiExtractedWorkloadLineSchema
>;

export const AiExtractionResponseSchema = z.object({
  workloads: z
    .array(AiExtractedWorkloadLineSchema)
    .min(1, "At least one workload must be extracted")
    .max(20, "Cannot extract more than 20 workloads at once"),
  summary: z.string().trim().min(1).max(500).optional(),
});

export type AiExtractionResponse = z.infer<typeof AiExtractionResponseSchema>;
