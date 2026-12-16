import { NextRequest, NextResponse } from "next/server";
import { runOptimizationEngine } from "@/lib/calculations/optimizationEngine";
import {
  CalculationValidationError,
  MissingPricingError,
} from "@/lib/calculations/types";
import {
  PayloadTooLargeError,
  readJsonWithMaxBytes,
} from "@/lib/security/request-guards";
import { WorkloadFormSchema } from "@/lib/validations/workload";

const MAX_BODY_BYTES = 64 * 1024; // 64 KB

export async function POST(request: NextRequest) {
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

  const parsed = WorkloadFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message:
            parsed.error.issues[0]?.message ?? "Invalid workload payload.",
        },
      },
      { status: 400 }
    );
  }

  try {
    const report = runOptimizationEngine(parsed.data.lines);
    return NextResponse.json({ data: report }, { status: 200 });
  } catch (err) {
    if (
      err instanceof CalculationValidationError ||
      err instanceof MissingPricingError
    ) {
      return NextResponse.json(
        { error: { code: "CALCULATION_ERROR", message: err.message } },
        { status: 400 }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to compute cost optimization report.",
        },
      },
      { status: 500 }
    );
  }
}
