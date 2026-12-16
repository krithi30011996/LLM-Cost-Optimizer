import type { OptimizationReport } from "@/lib/calculations/types";
import { prisma } from "@/lib/db";

const PUBLIC_REPORT_ID_REGEX = /^[a-zA-Z0-9_-]{6,64}$/;

export function isValidPublicReportId(reportId: string): boolean {
  return PUBLIC_REPORT_ID_REGEX.test(reportId);
}

export interface PublicWorkloadLineSummary {
  label: string;
  provider: string;
  model: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: string;
  qualityRequirement: string;
}

export interface PublicReportData {
  reportId: string;
  createdAt: string;
  pricingVersion: string;
  report: OptimizationReport;
  workloads: PublicWorkloadLineSummary[];
}

/**
 * Loads a saved report for public sharing.
 * Strictly strips all PII (email, companyName, role, monthlySpendBand),
 * internal primary keys, and inputHash. Returns null for invalid or missing IDs.
 */
export async function getPublicReport(
  reportId: string,
  db: typeof prisma = prisma
): Promise<PublicReportData | null> {
  if (!isValidPublicReportId(reportId)) {
    return null;
  }

  const record = await db.workloadReport.findUnique({
    where: { shareId: reportId },
    select: {
      shareId: true,
      pricingVersion: true,
      createdAt: true,
      optimizationBreakdown: true,
      lines: {
        select: {
          label: true,
          provider: true,
          model: true,
          monthlyRequests: true,
          avgInputTokens: true,
          avgOutputTokens: true,
          taskType: true,
          qualityRequirement: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!record) {
    return null;
  }

  return {
    reportId: record.shareId,
    createdAt: record.createdAt.toISOString(),
    pricingVersion: record.pricingVersion,
    report: record.optimizationBreakdown as unknown as OptimizationReport,
    workloads: record.lines,
  };
}
