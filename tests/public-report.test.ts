// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { prisma } from "@/lib/db";
import {
  getPublicReport,
  isValidPublicReportId,
} from "@/lib/reports/get-public-report";

const SAMPLE_REPORT_RECORD = {
  shareId: "abc123xyz",
  pricingVersion: "2026-12-16",
  createdAt: new Date("2026-12-16T12:00:00.000Z"),
  optimizationBreakdown: {
    currentMonthlyCostUsd: 1250,
    optimizedMonthlyCostUsd: 450,
    monthlySavingsUsd: 800,
    annualSavingsUsd: 9600,
    savingsPercentage: 64,
    status: "optimized_savings_found",
    honestResultMessage: "Saved $800.00/month",
    suggestPriceDropAlerts: false,
    highlightCommittedCapacity: false,
    perLineBreakdown: [],
    savingsByLever: [],
    recommendedModels: [],
    assumptions: [],
    pricingSources: [],
    pricingVerifiedDate: "2026-12-16",
  },
  lines: [
    {
      label: "Support Chatbot",
      provider: "openai",
      model: "gpt-4o",
      monthlyRequests: 100000,
      avgInputTokens: 3000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
    },
  ],
};

describe("Public Report Loader & Privacy Separation", () => {
  it("validates public report IDs and rejects malformed/unsafe IDs", () => {
    expect(isValidPublicReportId("abc123xyz")).toBe(true);
    expect(isValidPublicReportId("clx9_abc-123")).toBe(true);
    expect(isValidPublicReportId("short")).toBe(false);
    expect(isValidPublicReportId("../etc/passwd")).toBe(false);
    expect(isValidPublicReportId("abc;DROP TABLE")).toBe(false);
  });

  it("loads valid public report without selecting or exposing PII", async () => {
    const findUnique = vi.fn().mockResolvedValue(SAMPLE_REPORT_RECORD);
    const mockDb = {
      workloadReport: { findUnique },
    } as unknown as typeof prisma;

    const result = await getPublicReport("abc123xyz", mockDb);
    expect(result).not.toBeNull();
    expect(result?.reportId).toBe("abc123xyz");
    expect(result?.report.monthlySavingsUsd).toBe(800);
    expect(result?.workloads).toHaveLength(1);

    // Verify Prisma select explicitly excludes leads, emailDeliveries, inputHash, and internal id
    const selectArg = (
      findUnique.mock.calls[0]?.[0] as { select: Record<string, unknown> }
    ).select;
    expect(selectArg).not.toHaveProperty("leads");
    expect(selectArg).not.toHaveProperty("emailDeliveries");
    expect(selectArg).not.toHaveProperty("inputHash");
    expect(selectArg).not.toHaveProperty("id");
  });

  it("returns null for invalid or missing report IDs", async () => {
    const findUnique = vi.fn(async () => null);
    const mockDb = {
      workloadReport: { findUnique },
    } as unknown as typeof prisma;

    expect(await getPublicReport("../bad", mockDb)).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();

    expect(await getPublicReport("missing123", mockDb)).toBeNull();
    expect(findUnique).toHaveBeenCalledTimes(1);
  });
});

describe("Public Report Metadata & Dynamic Open Graph Image", () => {
  it("generates Open Graph, Twitter, and canonical metadata for valid report", async () => {
    vi.resetModules();
    vi.doMock("@/components/results/optimization-results", () => ({
      OptimizationResults: () => null,
    }));
    vi.doMock("@/components/results/public-report-view", () => ({
      PublicReportView: () => null,
    }));
    vi.doMock("@/components/results/share-report-bar", () => ({
      ShareReportBar: () => null,
    }));
    vi.doMock("@/lib/reports/get-public-report", () => ({
      getPublicReport: vi.fn(async () => ({
        reportId: "abc123xyz",
        createdAt: "2026-12-16T12:00:00.000Z",
        pricingVersion: "2026-12-16",
        report: SAMPLE_REPORT_RECORD.optimizationBreakdown,
        workloads: SAMPLE_REPORT_RECORD.lines,
      })),
    }));

    const { generateMetadata } = await import("@/app/report/[reportId]/page");
    const meta = await generateMetadata({
      params: Promise.resolve({ reportId: "abc123xyz" }),
    });

    expect(meta.title).toContain("$800.00/mo");
    expect(meta.alternates?.canonical).toContain("/report/abc123xyz");
    expect(meta.openGraph?.title).toContain("$800.00/mo");
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    vi.doUnmock("@/lib/reports/get-public-report");
    vi.doUnmock("@/components/results/optimization-results");
    vi.doUnmock("@/components/results/public-report-view");
    vi.doUnmock("@/components/results/share-report-bar");
  }, 15000);

  it("returns 200 PNG ImageResponse for valid report and 404 for missing report", async () => {
    vi.resetModules();
    vi.doMock("@/components/results/optimization-results", () => ({
      OptimizationResults: () => null,
    }));
    vi.doMock("@/components/results/public-report-view", () => ({
      PublicReportView: () => null,
    }));
    vi.doMock("@/components/results/share-report-bar", () => ({
      ShareReportBar: () => null,
    }));
    vi.doMock("@/lib/reports/get-public-report", () => ({
      getPublicReport: vi.fn(async (id: string) =>
        id === "abc123xyz"
          ? {
              reportId: "abc123xyz",
              createdAt: "2026-12-16T12:00:00.000Z",
              pricingVersion: "2026-12-16",
              report: SAMPLE_REPORT_RECORD.optimizationBreakdown,
              workloads: SAMPLE_REPORT_RECORD.lines,
            }
          : null
      ),
    }));

    const { default: OpenGraphImage } =
      await import("@/app/report/[reportId]/opengraph-image");

    const validRes = await OpenGraphImage({
      params: Promise.resolve({ reportId: "abc123xyz" }),
    });
    expect(validRes.status).toBe(200);
    expect(validRes.headers.get("content-type")).toContain("image/png");

    const missingRes = await OpenGraphImage({
      params: Promise.resolve({ reportId: "unknown999" }),
    });
    expect(missingRes.status).toBe(404);
    vi.doUnmock("@/lib/reports/get-public-report");
  });
});
