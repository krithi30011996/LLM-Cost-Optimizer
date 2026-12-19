import { NextRequest, NextResponse } from "next/server";
import {
  releaseSharedReservedAiBudget,
  reserveSharedDailyAiBudget,
} from "@/lib/ai/budget";
import {
  AiExtractionError,
  extractWorkloadWithGemini,
} from "@/lib/ai/extract-workload";
import { checkSharedRateLimit } from "@/lib/ai/rate-limit";
import { getServerEnv } from "@/lib/env";
import {
  PayloadTooLargeError,
  getClientIp,
  readJsonWithMaxBytes,
} from "@/lib/security/request-guards";
import { AiIntakeRequestSchema } from "@/lib/validations/ai-intake";

const MAX_AI_BODY_BYTES = 32 * 1024; // 32 KB
const ONE_MINUTE_MS = 60_000;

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

  // 1. Shared server-side rate limiting
  const rateLimit = await checkSharedRateLimit({
    scope: "ai",
    clientIp,
    limit: env.AI_RATE_LIMIT_PER_MINUTE,
    windowMs: ONE_MINUTE_MS,
  });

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

  // 2. Enforce max request body size & parse JSON
  let body: unknown;
  try {
    body = await readJsonWithMaxBytes(request, MAX_AI_BODY_BYTES);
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
  const budget = await reserveSharedDailyAiBudget(env.AI_DAILY_BUDGET_USD);
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "BUDGET_EXHAUSTED",
          message:
            "Daily AI extraction budget has been reached. AI extraction is temporarily disabled—please use the manual workload form below.",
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
    if (err instanceof AiExtractionError && err.code === "AI_NOT_CONFIGURED") {
      await releaseSharedReservedAiBudget();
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
