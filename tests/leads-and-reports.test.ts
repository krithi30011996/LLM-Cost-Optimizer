// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetDailyBudgetForTests } from "@/lib/ai/budget";
import { resetRateLimiterForTests } from "@/lib/ai/rate-limit";
import type { prisma } from "@/lib/db";
import { sendReportEmail } from "@/lib/email/send-report-email";
import { saveWorkloadReportAndLead } from "@/lib/reports/save-report";
import { LeadSchema, SaveReportRequestSchema } from "@/lib/validations/lead";
import { createDefaultWorkloadLine } from "@/lib/validations/workload";
import { POST as extractWorkloadPost } from "@/app/api/ai/extract-workload/route";
import { POST as saveReportPost } from "@/app/api/reports/save/route";

function createMockDb(options?: {
  existingShareId?: string;
  throwOnTransaction?: boolean;
}) {
  const emailDeliveries: Array<Record<string, unknown>> = [];

  const db = {
    workloadReport: {
      findFirst: vi.fn(async () =>
        options?.existingShareId
          ? {
              shareId: options.existingShareId,
              optimizationBreakdown: {
                currentMonthlyCostUsd: 500,
                optimizedMonthlyCostUsd: 200,
                monthlySavingsUsd: 300,
                annualSavingsUsd: 3600,
              },
            }
          : null
      ),
    },
    $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => {
      if (options?.throwOnTransaction) {
        throw new Error("Connection refused");
      }
      const tx = {
        workloadReport: {
          create: vi.fn(async () => ({
            id: "rep_123",
            shareId: "share_abc123",
          })),
        },
      };
      return cb(tx);
    }),
    emailDelivery: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        emailDeliveries.push(data);
        return { id: "em_1", ...data };
      }),
    },
  };

  return {
    db: db as unknown as typeof prisma,
    emailDeliveries,
  };
}

describe("Lead Validation", () => {
  it("rejects invalid emails and missing required fields", () => {
    expect(LeadSchema.safeParse({ email: "" }).success).toBe(false);
    expect(LeadSchema.safeParse({ email: "not-an-email" }).success).toBe(false);

    const valid = LeadSchema.safeParse({
      email: "  Alex@Company.com ",
      companyName: "Acme AI",
      role: "CTO",
      monthlySpendBand: "2500_10000",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("alex@company.com");
    }

    expect(
      SaveReportRequestSchema.safeParse({
        lead: { email: "alex@company.com" },
        lines: [],
      }).success
    ).toBe(false);
  });
});

describe("Report Persistence & Resend Email", () => {
  it("saves report, recalculates on server, and sends email via Resend", async () => {
    const { db, emailDeliveries } = createMockDb();
    const lines = [createDefaultWorkloadLine(1)];

    const result = await saveWorkloadReportAndLead(
      {
        lead: { email: "alex@company.com", companyName: "Acme AI" },
        lines,
      },
      {
        db,
        appUrl: "https://tokenwise.example.com",
        emailClient: {
          send: async () => ({ id: "msg_resend_1" }),
        },
      }
    );

    expect(result.shareId).toBe("share_abc123");
    expect(result.duplicate).toBe(false);
    expect(result.emailStatus).toBe("sent");
    expect(result.report.currentMonthlyCostUsd).toBeGreaterThan(0);
    expect(emailDeliveries[0]?.status).toBe("sent");
  });

  it("handles duplicate submissions without creating new reports or emails", async () => {
    const { db, emailDeliveries } = createMockDb({
      existingShareId: "share_existing_99",
    });

    const result = await saveWorkloadReportAndLead(
      {
        lead: { email: "alex@company.com" },
        lines: [createDefaultWorkloadLine(1)],
      },
      { db }
    );

    expect(result.duplicate).toBe(true);
    expect(result.shareId).toBe("share_existing_99");
    expect(result.emailStatus).toBe("skipped");
    expect(emailDeliveries).toHaveLength(0);
  });

  it("preserves the saved report even when Resend email delivery fails", async () => {
    const { db, emailDeliveries } = createMockDb();

    const result = await saveWorkloadReportAndLead(
      {
        lead: { email: "alex@company.com" },
        lines: [createDefaultWorkloadLine(1)],
      },
      {
        db,
        emailClient: {
          send: async () => ({ error: "Resend 500 error" }),
        },
      }
    );

    expect(result.shareId).toBe("share_abc123");
    expect(result.emailStatus).toBe("failed");
    expect(result.emailError).toBe("Resend 500 error");
    expect(emailDeliveries[0]?.status).toBe("failed");
  });

  it("returns failed status safely when RESEND_API_KEY is missing", async () => {
    const res = await sendReportEmail({
      lead: { email: "alex@company.com" },
      report: {
        currentMonthlyCostUsd: 100,
        optimizedMonthlyCostUsd: 50,
        monthlySavingsUsd: 50,
        annualSavingsUsd: 600,
        savingsPercentage: 50,
        status: "optimized_savings_found",
        honestResultMessage: "Saved $50/mo",
        suggestPriceDropAlerts: false,
        highlightCommittedCapacity: false,
        perLineBreakdown: [],
        savingsByLever: [],
        recommendedModels: [],
        assumptions: [],
        pricingSources: [],
        pricingVerifiedDate: "2026-12-16",
      },
      shareId: "share_1",
      appUrl: "http://localhost:3000",
    });

    expect(res.status).toBe("failed");
    expect(res.errorMessage).toContain("RESEND_API_KEY");
  });
});

describe("Abuse Protection: Rate Limiting, DB Failure & AI Budget", () => {
  beforeEach(() => {
    resetRateLimiterForTests();
    resetDailyBudgetForTests();
    delete process.env.DATABASE_URL;
  });

  it("enforces IP-based rate limiting on lead submission", async () => {
    process.env.LEAD_RATE_LIMIT_PER_15M = "2";
    const makeReq = () =>
      new NextRequest("http://localhost:3000/api/reports/save", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          lead: { email: "invalid-email" },
          lines: [createDefaultWorkloadLine(1)],
        }),
      });

    // First 2 requests pass rate limit (fail on validation -> 400)
    expect((await saveReportPost(makeReq())).status).toBe(400);
    expect((await saveReportPost(makeReq())).status).toBe(400);

    // 3rd request is rate limited -> 429
    const limited = await saveReportPost(makeReq());
    expect(limited.status).toBe(429);
    delete process.env.LEAD_RATE_LIMIT_PER_15M;
  });

  it("handles database failure cleanly during save", async () => {
    const { db } = createMockDb({ throwOnTransaction: true });
    await expect(
      saveWorkloadReportAndLead(
        {
          lead: { email: "alex@company.com" },
          lines: [createDefaultWorkloadLine(1)],
        },
        { db }
      )
    ).rejects.toThrow("Connection refused");
  });

  it("blocks AI extraction when daily AI budget is exhausted", async () => {
    process.env.AI_DAILY_BUDGET_USD = "0.01";
    const req = new NextRequest(
      "http://localhost:3000/api/ai/extract-workload",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.20",
        },
        body: JSON.stringify({
          description:
            "We run a customer support chatbot with 40,000 monthly requests.",
        }),
      }
    );

    const res = await extractWorkloadPost(req);
    expect(res.status).toBe(429);
    const body = (await res.json()) as { error?: { code?: string } };
    expect(body.error?.code).toBe("BUDGET_EXHAUSTED");
    delete process.env.AI_DAILY_BUDGET_USD;
  });
});
