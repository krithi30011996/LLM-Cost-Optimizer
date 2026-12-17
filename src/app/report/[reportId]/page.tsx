import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerEnv } from "@/lib/env";
import { getPublicReport } from "@/lib/reports/get-public-report";
import { PublicReportView } from "@/components/results/public-report-view";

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

  return <PublicReportView data={data} reportUrl={reportUrl} />;
}
