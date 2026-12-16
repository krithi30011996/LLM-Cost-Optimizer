import { z } from "zod";
import { WorkloadFormSchema } from "@/lib/validations/workload";

export const SPEND_BAND_OPTIONS = [
  { value: "under_500", label: "Under $500 / month" },
  { value: "500_2500", label: "$500 – $2,500 / month" },
  { value: "2500_10000", label: "$2,500 – $10,000 / month" },
  { value: "10000_50000", label: "$10,000 – $50,000 / month" },
  { value: "over_50000", label: "$50,000+ / month" },
] as const;

const SPEND_BAND_VALUES = [
  "under_500",
  "500_2500",
  "2500_10000",
  "10000_50000",
  "over_50000",
] as const;

export type SpendBand = (typeof SPEND_BAND_VALUES)[number];

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined));

export const LeadSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .max(254, "Email address is too long")
    .email("Enter a valid email address")
    .transform((v) => v.toLowerCase()),
  companyName: optionalTrimmed(120),
  role: optionalTrimmed(100),
  monthlySpendBand: z
    .enum(SPEND_BAND_VALUES)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export interface LeadInput {
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: SpendBand;
}

export const SaveReportRequestSchema = z.object({
  lead: LeadSchema,
  lines: WorkloadFormSchema.shape.lines,
});

export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;
