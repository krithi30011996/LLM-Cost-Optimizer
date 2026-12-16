import { createHash } from "crypto";
import { runOptimizationEngine } from "@/lib/calculations/optimizationEngine";
import type { OptimizationReport } from "@/lib/calculations/types";
import { prisma } from "@/lib/db";
import {
  sendReportEmail,
  type ResendClientLike,
} from "@/lib/email/send-report-email";
import { PRICING_LAST_VERIFIED_DATE } from "@/lib/pricing/data";
import type { LeadInput } from "@/lib/validations/lead";
import type { WorkloadLine } from "@/lib/validations/workload";

if (typeof window !== "undefined") {
  throw new Error("save-report.ts must only be used on the server.");
}

export interface SaveReportResult {
  shareId: string;
  report: OptimizationReport;
  duplicate: boolean;
  emailStatus: "sent" | "failed" | "skipped";
  emailError?: string;
}

export function computeReportInputHash(
  email: string,
  lines: readonly WorkloadLine[]
): string {
  const canonicalLines = lines.map((l) => ({
    provider: l.provider,
    model: l.model,
    monthlyRequests: l.monthlyRequests,
    avgInputTokens: l.avgInputTokens,
    avgOutputTokens: l.avgOutputTokens,
    taskType: l.taskType,
    qualityRequirement: l.qualityRequirement,
    repeatedPrefixPct: l.repeatedPrefixPct,
    batchablePct: l.batchablePct,
  }));

  return createHash("sha256")
    .update(
      JSON.stringify({ email: email.toLowerCase(), lines: canonicalLines })
    )
    .digest("hex");
}

export interface SaveReportDependencies {
  db?: typeof prisma;
  emailClient?: ResendClientLike;
  appUrl?: string;
  resendApiKey?: string;
  resendFromEmail?: string;
}

/**
 * Recalculates optimization report strictly on the server, deduplicates
 * identical submissions, persists report + lines + lead in a transaction,
 * and dispatches email via Resend without losing the report if email fails.
 */
export async function saveWorkloadReportAndLead(
  params: {
    lead: LeadInput;
    lines: readonly WorkloadLine[];
  },
  deps: SaveReportDependencies = {}
): Promise<SaveReportResult> {
  const db = deps.db ?? prisma;
  const { lead, lines } = params;

  // 1. Always recalculate report on the server (never trust client-submitted savings)
  const report = runOptimizationEngine(lines);
  const inputHash = computeReportInputHash(lead.email, lines);

  // 2. Duplicate submission check (same email + identical workload configuration)
  const existing = await db.workloadReport.findFirst({
    where: { inputHash },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    return {
      shareId: existing.shareId,
      report: existing.optimizationBreakdown as unknown as OptimizationReport,
      duplicate: true,
      emailStatus: "skipped",
    };
  }

  // 3. Persist WorkloadReport, WorkloadLines, and Lead atomically
  const saved = await db.$transaction(async (tx) => {
    const createdReport = await tx.workloadReport.create({
      data: {
        inputHash,
        currentMonthlyCostUsd: report.currentMonthlyCostUsd,
        optimizedMonthlyCostUsd: report.optimizedMonthlyCostUsd,
        monthlySavingsUsd: report.monthlySavingsUsd,
        annualSavingsUsd: report.annualSavingsUsd,
        savingsPercentage: report.savingsPercentage,
        status: report.status,
        optimizationBreakdown: JSON.parse(JSON.stringify(report)),
        pricingVersion: PRICING_LAST_VERIFIED_DATE,
        lines: {
          create: lines.map((l, idx) => ({
            label: l.label?.trim() || `Workload #${idx + 1}`,
            provider: l.provider,
            model: l.model,
            monthlyRequests: l.monthlyRequests,
            avgInputTokens: l.avgInputTokens,
            avgOutputTokens: l.avgOutputTokens,
            taskType: l.taskType,
            qualityRequirement: l.qualityRequirement,
            repeatedPrefixPct: l.repeatedPrefixPct,
            batchablePct: l.batchablePct,
          })),
        },
        leads: {
          create: {
            email: lead.email,
            companyName: lead.companyName,
            role: lead.role,
            monthlySpendBand: lead.monthlySpendBand,
          },
        },
      },
    });

    return createdReport;
  });

  // 4. Send transactional email via Resend (failures never roll back the saved report)
  const emailResult = await sendReportEmail({
    lead,
    report,
    shareId: saved.shareId,
    appUrl: deps.appUrl ?? "http://localhost:3000",
    apiKey: deps.resendApiKey,
    fromEmail: deps.resendFromEmail,
    client: deps.emailClient,
  });

  try {
    await db.emailDelivery.create({
      data: {
        reportId: saved.id,
        recipientEmail: lead.email,
        status: emailResult.status,
        providerMessageId: emailResult.providerMessageId,
        errorMessage: emailResult.errorMessage,
      },
    });
  } catch {
    // Non-fatal: email delivery audit log failure must not fail the saved report response
  }

  return {
    shareId: saved.shareId,
    report,
    duplicate: false,
    emailStatus: emailResult.status,
    emailError: emailResult.errorMessage,
  };
}
