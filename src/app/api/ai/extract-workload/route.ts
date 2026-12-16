import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { releaseReservedAiBudget, reserveDailyAiBudget } from "@/lib/ai/budget";
import {
  AiExtractionError,
  extractWorkloadWithGemini,
} from "@/lib/ai/extract-workload";
import { checkAiRateLimit } from "@/lib/ai/rate-limit";
import { AiIntakeRequestSchema } from "@/lib/validations/ai-intake";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous-local";
}

export async function POST(request: NextRequest) {
  const env = getServerEnv();
  const clientIp = getClientIp(request);

  // 1. Server-side rate limiting
  const rateLimit = checkAiRateLimit(clientIp, env.AI_RATE_LIMIT_PER_MINUTE);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: `Too many AI extraction requests. Please wait ${rateLimit.retryAfterSeconds}s or use the manual workload form.`,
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

  // 2. Parse & validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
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

  const parsedRequest = AiIntakeRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsedRequest.error.issues[0]?.message ??
            "Invalid workload description.",
        },
      },
      { status: 400 }
    );
  }

  // 3. Enforce hard daily AI spending limit
  const budget = reserveDailyAiBudget(env.AI_DAILY_BUDGET_USD);
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "BUDGET_EXHAUSTED",
          message:
            "Daily AI extraction budget has been reached. Please use the manual workload form below.",
        },
      },
      { status: 429 }
    );
  }

  // 4. Execute Gemini extraction with timeout and strict Zod validation
  try {
    const extraction = await extractWorkloadWithGemini({
      description: parsedRequest.data.description,
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
    });

    return NextResponse.json({ data: extraction }, { status: 200 });
  } catch (err) {
    // Release reservation if call never ran (e.g. missing API key)
    if (err instanceof AiExtractionError && err.code === "AI_NOT_CONFIGURED") {
      releaseReservedAiBudget();
    }

    if (err instanceof AiExtractionError) {
      return NextResponse.json(
        {
          error: {
            code: err.code,
            message: err.message,
          },
        },
        { status: err.statusCode }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message:
            "Unexpected error during AI workload extraction. You can continue with the manual workload form.",
        },
      },
      { status: 500 }
    );
  }
}
