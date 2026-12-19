import { NextRequest, NextResponse } from "next/server";
import { checkSharedRateLimit } from "@/lib/ai/rate-limit";
import { getServerEnv } from "@/lib/env";
import { saveWorkloadReportAndLead } from "@/lib/reports/save-report";
import {
  PayloadTooLargeError,
  getClientIp,
  readJsonWithMaxBytes,
} from "@/lib/security/request-guards";
import { SaveReportRequestSchema } from "@/lib/validations/lead";

const MAX_BODY_BYTES = 64 * 1024; // 64 KB
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  let env;
  try {
    env = getServerEnv();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "CONFIG_ERROR",
          message: "Server environment configuration is invalid.",
        },
      },
      { status: 500 }
    );
  }
  const clientIp = getClientIp(request);

  // 1. Shared IP-based rate limiting on lead submission
  const rateLimit = await checkSharedRateLimit({
    scope: "lead",
    clientIp,
    limit: env.LEAD_RATE_LIMIT_PER_15M,
    windowMs: FIFTEEN_MINUTES_MS,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many report submissions. Please try again in ${rateLimit.retryAfterSeconds}s.`,
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  // 2. Enforce max request body size & parse JSON
  let body: unknown;
  try {
    body = await readJsonWithMaxBytes(request, MAX_BODY_BYTES);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return NextResponse.json(
        { error: { code: "PAYLOAD_TOO_LARGE", message: err.message } },
        { status: 413 }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 }
    );
  }

  // 3. Server-side Zod validation
  const parsed = SaveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Invalid lead or workload data.",
        },
      },
      { status: 400 }
    );
  }

  // 4. Recalculate, deduplicate, persist, and send email
  try {
    const result = await saveWorkloadReportAndLead(
      {
        lead: parsed.data.lead,
        lines: parsed.data.lines,
      },
      {
        appUrl: env.NEXT_PUBLIC_APP_URL,
        resendApiKey: env.RESEND_API_KEY,
        resendFromEmail: env.RESEND_FROM_EMAIL,
      }
    );

    return NextResponse.json(
      { data: result },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_ERROR",
          message:
            "Unable to save your report right now. Please try again shortly.",
        },
      },
      { status: 503 }
    );
  }
}
