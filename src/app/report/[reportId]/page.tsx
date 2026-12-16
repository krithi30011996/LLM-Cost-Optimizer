import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerEnv } from "@/lib/env";
import { getPublicReport } from "@/lib/reports/get-public-report";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OptimizationResults } from "@/components/results/optimization-results";
import { ShareReportBar } from "@/components/results/share-report-bar";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ reportId: string }>;
}): Promise<Metadata> {
  const { reportId } = await params;
  const env = getServerEnv();
  const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const canonicalUrl = `${baseUrl}/report/${reportId}`;
  const ogImageUrl = `${canonicalUrl}/opengraph-image`;

  let data = null;
  try {
    data = await getPublicReport(reportId);
  } catch {
    data = null;
  }

  if (!data) {
    return {
      title: "Report Not Found — TokenWise",
      robots: { index: false, follow: false },
    };
  }

  const { report } = data;
  const monthlySavings = formatUsd(report.monthlySavingsUsd);
  const annualSavings = formatUsd(report.annualSavingsUsd);
  const currentCost = formatUsd(report.currentMonthlyCostUsd);
  const optimizedCost = formatUsd(report.optimizedMonthlyCostUsd);

  const title =
    report.status === "already_optimized"
      ? "TokenWise LLM Cost Analysis Report"
      : `TokenWise Report: Save ${monthlySavings}/mo (${annualSavings}/yr)`;

  const description = `Current monthly LLM spend: ${currentCost} -> Optimized: ${optimizedCost} (${report.savingsPercentage}% reduction across ${data.workloads.length} workload(s)).`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "TokenWise",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="text-muted-foreground mx-auto max-w-6xl px-4 py-12 text-sm sm:px-6">
          Loading cost optimization report...
        </div>
      }
    >
      <PublicReportContent params={params} />
    </Suspense>
  );
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const env = getServerEnv();
  const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const reportUrl = `${baseUrl}/report/${reportId}`;

  let data = null;
  try {
    data = await getPublicReport(reportId);
  } catch {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold">Report Temporarily Unavailable</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Could not connect to the report database. Please try again shortly.
        </p>
        <Link
          href="/analyze"
          className="text-primary mt-6 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workload Analyzer
        </Link>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const shareTitle = `TokenWise LLM Cost Report (${formatUsd(data.report.monthlySavingsUsd)}/mo savings)`;
  const shareText = `Current spend ${formatUsd(data.report.currentMonthlyCostUsd)}/mo -> Optimized ${formatUsd(data.report.optimizedMonthlyCostUsd)}/mo on TokenWise.`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Header & Share Bar */}
      <div className="border-border/60 mb-8 flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Public Cost Report</Badge>
            <span className="text-muted-foreground font-mono text-xs">
              ID: {data.reportId}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            TokenWise LLM Cost Optimization Report
          </h1>
          <p className="text-muted-foreground mt-1 text-xs">
            Generated {new Date(data.createdAt).toUTCString()} · Pricing catalog{" "}
            {data.pricingVersion}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:items-end">
          <ShareReportBar
            reportUrl={reportUrl}
            shareTitle={shareTitle}
            shareText={shareText}
          />
          <Link
            href="/analyze"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Analyze your own workloads
          </Link>
        </div>
      </div>

      {/* Sanitized Workload Volumes & Models Used */}
      {data.workloads.length > 0 && (
        <Card className="border-border/70 mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Workloads &amp; Models Analyzed
            </CardTitle>
            <CardDescription>
              Anonymized workload volumes and model selections (private lead
              details excluded).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.workloads.map((w, idx) => (
              <div
                key={`${w.label}-${idx}`}
                className="border-border/70 space-y-1 rounded-lg border p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{w.label}</span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {w.model}
                  </Badge>
                </div>
                <p className="text-muted-foreground font-mono">
                  {w.monthlyRequests.toLocaleString()} req/mo ·{" "}
                  {w.avgInputTokens.toLocaleString()} in /{" "}
                  {w.avgOutputTokens.toLocaleString()} out
                </p>
                <p className="text-muted-foreground">
                  {w.taskType.replace("_", " ")} ·{" "}
                  {w.qualityRequirement.replace("_", " ")}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Full Cost Breakdown & Savings Chart */}
      <OptimizationResults report={data.report} readOnly />
    </div>
  );
}
