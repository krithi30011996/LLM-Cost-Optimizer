import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error(
    "src/lib/env.ts must only be imported on the server. Never expose secrets to client code."
  );
}

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required").optional(),
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required").optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  AI_DAILY_BUDGET_USD: z.coerce.number().positive().default(1.0),
  AI_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(10),
  LEAD_RATE_LIMIT_PER_15M: z.coerce.number().int().positive().default(5),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required").optional(),
  RESEND_FROM_EMAIL: z
    .string()
    .trim()
    .refine(
      (val) => {
        const match = val.match(/^.+<([^<>]+)>$/);
        const candidate = match ? match[1]!.trim() : val;
        return z.string().email().safeParse(candidate).success;
      },
      { message: "RESEND_FROM_EMAIL must be a valid email or 'Name <email>'" }
    )
    .optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Validated server-side environment configuration.
 * Individual feature modules should assert the specific keys they require at runtime.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment configuration: ${parsed.error.message}`
    );
  }
  return parsed.data;
}
