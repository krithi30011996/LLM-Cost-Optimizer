import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;
  if (!shareId || shareId.length > 64) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Invalid report identifier." } },
      { status: 400 }
    );
  }

  try {
    const report = await prisma.workloadReport.findUnique({
      where: { shareId },
      select: {
        shareId: true,
        currentMonthlyCostUsd: true,
        optimizedMonthlyCostUsd: true,
        monthlySavingsUsd: true,
        annualSavingsUsd: true,
        savingsPercentage: true,
        status: true,
        optimizationBreakdown: true,
        pricingVersion: true,
        createdAt: true,
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Saved report not found." } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: report }, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_ERROR",
          message: "Unable to retrieve saved report.",
        },
      },
      { status: 503 }
    );
  }
}
