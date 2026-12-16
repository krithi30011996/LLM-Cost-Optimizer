import { z } from "zod";
import {
  PROVIDER_IDS,
  getDefaultModelForProvider,
  isValidProviderModelPair,
} from "@/lib/pricing/models";

export const TASK_TYPE_OPTIONS = [
  { value: "chat", label: "Chat" },
  { value: "classification_extraction", label: "Classification / extraction" },
  { value: "summarization", label: "Summarization" },
  { value: "code_generation", label: "Code generation" },
  { value: "rag_qa", label: "RAG / Q&A" },
  { value: "agentic_multistep", label: "Agentic / multi-step" },
] as const;

export type TaskType = (typeof TASK_TYPE_OPTIONS)[number]["value"];

const TASK_TYPE_VALUES = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
] as const;

export const QUALITY_REQUIREMENT_OPTIONS = [
  {
    value: "frontier",
    label: "Must stay frontier",
    hint: "Requires top-tier reasoning and accuracy",
  },
  {
    value: "good_enough",
    label: "Good enough is fine",
    hint: "Open to mid-tier models with strong quality/cost ratio",
  },
  {
    value: "cheapest",
    label: "Cheapest that works",
    hint: "Prioritize maximum cost reduction",
  },
] as const;

export type QualityRequirement =
  (typeof QUALITY_REQUIREMENT_OPTIONS)[number]["value"];

const QUALITY_VALUES = ["frontier", "good_enough", "cheapest"] as const;

const requiredNumber = <T extends z.ZodType<number>>(schema: T) =>
  z.preprocess(
    (val) =>
      val === null ||
      val === undefined ||
      val === "" ||
      (typeof val === "number" && Number.isNaN(val))
        ? undefined
        : val,
    schema
  );

export const WorkloadLineSchema = z
  .object({
    id: z.string().min(1, "Workload ID is required"),
    label: z
      .string()
      .trim()
      .max(80, "Workload name must be 80 characters or fewer")
      .optional(),
    provider: z.enum(PROVIDER_IDS, {
      message: "Select a valid LLM provider",
    }),
    model: z.string().min(1, "Select a model"),
    monthlyRequests: requiredNumber(
      z.coerce
        .number({ message: "Enter a valid number of monthly requests" })
        .int("Monthly requests must be a whole number")
        .min(1, "Monthly requests must be at least 1")
        .max(10_000_000_000, "Monthly requests cannot exceed 10B")
    ),
    avgInputTokens: requiredNumber(
      z.coerce
        .number({ message: "Enter a valid average input token count" })
        .int("Average input tokens must be a whole number")
        .min(1, "Average input tokens must be at least 1")
        .max(2_000_000, "Average input tokens cannot exceed 2,000,000")
    ),
    avgOutputTokens: requiredNumber(
      z.coerce
        .number({ message: "Enter a valid average output token count" })
        .int("Average output tokens must be a whole number")
        .min(1, "Average output tokens must be at least 1")
        .max(1_000_000, "Average output tokens cannot exceed 1,000,000")
    ),
    taskType: z.enum(TASK_TYPE_VALUES, {
      message: "Select a task type",
    }),
    qualityRequirement: z.enum(QUALITY_VALUES, {
      message: "Select a quality requirement",
    }),
    repeatedPrefixPct: requiredNumber(
      z.coerce
        .number({ message: "Enter a valid percentage (0–100)" })
        .min(0, "Repeated prefix percentage cannot be below 0%")
        .max(100, "Repeated prefix percentage cannot exceed 100%")
    ),
    batchablePct: requiredNumber(
      z.coerce
        .number({ message: "Enter a valid percentage (0–100)" })
        .min(0, "Batchable percentage cannot be below 0%")
        .max(100, "Batchable percentage cannot exceed 100%")
    ),
    aiMeta: z
      .object({
        inferredFields: z.array(z.string()),
        uncertainFields: z.array(
          z.object({
            field: z.string(),
            reason: z.string(),
          })
        ),
        confirmed: z.boolean(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (!isValidProviderModelPair(data.provider, data.model)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["model"],
        message: "Selected model does not belong to the chosen provider",
      });
    }
  });

export const WorkloadFormSchema = z.object({
  lines: z
    .array(WorkloadLineSchema)
    .min(1, "Add at least one workload line to continue"),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;
export type WorkloadFormValues = z.infer<typeof WorkloadFormSchema>;

export function createDefaultWorkloadLine(index = 1): WorkloadLine {
  const defaultProvider = "openai" as const;
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label: `Workload #${index}`,
    provider: defaultProvider,
    model: getDefaultModelForProvider(defaultProvider),
    monthlyRequests: 100_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 35,
    batchablePct: 15,
  };
}
