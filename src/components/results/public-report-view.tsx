"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowLeft,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cpu,
  ExternalLink,
  Info,
  Sparkles,
} from "lucide-react";
import type { OptimizationLeverId } from "@/lib/calculations/types";
import type { PublicReportData } from "@/lib/reports/get-public-report";
import { ShareReportBar } from "@/components/results/share-report-bar";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PublicReportViewProps {
  data: PublicReportData;
  reportUrl: string;
}

const STRATEGY_DESCRIPTIONS: Record<OptimizationLeverId, string> = {
  model_downgrade:
    "Routes eligible traffic to lower-cost models meeting quality and context constraints.",
  prompt_caching:
    "Applies provider-specific cache read discounts and write fees to repeated prefixes.",
  batch_processing:
    "Applies asynchronous 24-hour Batch API discounts strictly to latency-tolerant requests.",
  routing_optimization:
    "Splits remaining real-time traffic between economy and complex tiers without overlapping batch.",
  committed_capacity:
    "Applies Meterline's assumed flat 20% discount to remaining eligible spend (assignment assumption).",
};

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PublicReportView({ data, reportUrl }: PublicReportViewProps) {
  const { report, workloads } = data;
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>(
    {}
  );

  const toggleRow = (id: string) => {
    setExpandedRowIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const shareTitle = `TokenWise LLM Cost Report (${formatUsd(report.monthlySavingsUsd)}/mo savings)`;
  const shareText = `Current spend ${formatUsd(report.currentMonthlyCostUsd)}/mo -> Optimized ${formatUsd(report.optimizedMonthlyCostUsd)}/mo on TokenWise.`;

  const comparisonData = [
    {
      name: "Monthly Spend",
      current: report.currentMonthlyCostUsd,
      optimized: report.optimizedMonthlyCostUsd,
    },
    ...report.perLineBreakdown.map((l) => ({
      name: l.label,
      current: Number(l.baseline.totalMonthlyCostUsd.toFixed(2)),
      optimized: Number(l.optimizedMonthlyCostUsd.toFixed(2)),
    })),
  ];

  const optimizedRatioPct =
    report.currentMonthlyCostUsd > 0
      ? Math.max(
          0,
          Math.min(
            100,
            (report.optimizedMonthlyCostUsd / report.currentMonthlyCostUsd) *
              100
          )
        )
      : 100;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* 1. Report Header */}
      <header className="border-border/70 bg-card flex flex-col justify-between gap-6 rounded-xl border p-6 shadow-xs lg:flex-row lg:items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-lg">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-semibold tracking-tight">
              TokenWise
            </span>
            <Badge variant="outline" className="font-mono text-xs">
              ID: {data.reportId}
            </Badge>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              AI Cost Optimization Report
            </h1>
            <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Created {new Date(data.createdAt).toUTCString()}
              </span>
              <span>·</span>
              <span>Pricing catalog {data.pricingVersion}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 lg:items-end">
          <ShareReportBar
            reportUrl={reportUrl}
            shareTitle={shareTitle}
            shareText={shareText}
          />
          <Link
            href="/analyze"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium print:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Analyze your own workloads
          </Link>
        </div>
      </header>

      {/* 2. Executive Summary (4 KPI Cards) */}
      <section aria-label="Executive summary" className="space-y-3">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Executive Summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border/70 rounded-xl">
            <CardHeader className="pb-2">
              <CardDescription>Current Monthly Spend</CardDescription>
              <CardTitle className="font-mono text-2xl">
                <AnimatedNumber
                  value={report.currentMonthlyCostUsd}
                  prefix="$"
                />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="border-border/70 rounded-xl">
            <CardHeader className="pb-2">
              <CardDescription>Optimized Monthly Spend</CardDescription>
              <CardTitle className="font-mono text-2xl">
                <AnimatedNumber
                  value={report.optimizedMonthlyCostUsd}
                  prefix="$"
                />
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="border-primary/35 bg-primary/10 rounded-xl">
            <CardHeader className="pb-2">
              <CardDescription className="text-primary font-medium">
                Monthly Savings
              </CardDescription>
              <CardTitle className="text-primary font-mono text-2xl">
                <AnimatedNumber value={report.monthlySavingsUsd} prefix="$" />
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Badge
                variant="secondary"
                className="border-primary/25 bg-primary/15 text-primary border font-mono text-xs"
              >
                <ArrowDownRight className="mr-1 h-3 w-3" aria-hidden="true" />
                {report.savingsPercentage}% reduction
              </Badge>
            </CardContent>
          </Card>

          <Card className="border-primary/35 bg-primary/10 rounded-xl">
            <CardHeader className="pb-2">
              <CardDescription className="text-primary font-medium">
                Annual Savings
              </CardDescription>
              <CardTitle className="text-primary font-mono text-2xl">
                <AnimatedNumber value={report.annualSavingsUsd} prefix="$" />
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* 3. Cost Comparison */}
      <section aria-label="Cost comparison" className="space-y-4">
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                Current vs. Optimized Cost Comparison
              </CardTitle>
              <Badge variant="outline" className="font-mono text-xs">
                {formatUsd(report.monthlySavingsUsd)}/mo saved (
                {report.savingsPercentage}%)
              </Badge>
            </div>
            <CardDescription>{report.honestResultMessage}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">
                    Current Monthly Cost
                  </span>
                  <span className="font-mono font-medium">
                    {formatUsd(report.currentMonthlyCostUsd)}
                  </span>
                </div>
                <div className="bg-muted h-2.5 w-full overflow-hidden rounded-sm">
                  <div className="bg-muted-foreground/45 h-full w-full rounded-sm" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-primary font-medium">
                    Optimized Monthly Cost
                  </span>
                  <span className="text-primary font-mono font-semibold">
                    {formatUsd(report.optimizedMonthlyCostUsd)}
                  </span>
                </div>
                <div className="bg-muted h-2.5 w-full overflow-hidden rounded-sm">
                  <div
                    className="bg-primary h-full rounded-sm transition-all duration-500"
                    style={{ width: `${optimizedRatioPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div
              className="h-64 w-full"
              role="img"
              aria-label="Bar chart comparing current and optimized monthly spend"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis dataKey="name" tickLine={false} fontSize={12} />
                  <YAxis
                    tickLine={false}
                    fontSize={12}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <Tooltip
                    formatter={(val) => [
                      formatUsd(Number(val ?? 0)),
                      undefined,
                    ]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--card)",
                      color: "var(--card-foreground)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="current"
                    name="Current Spend"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="optimized"
                    name="Optimized Spend"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {report.status === "already_optimized" && (
              <div
                role="status"
                className="border-border bg-muted/40 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs"
              >
                <Bell className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{report.honestResultMessage}</span>
              </div>
            )}

            {report.highlightCommittedCapacity && (
              <div className="border-primary/30 bg-primary/5 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs">
                <Building2
                  className="text-primary mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Meterline Committed Capacity Highlight (&gt; $1,000/mo
                  savings): Step 6 includes Meterline&apos;s assumed 20%
                  discount (assignment assumption).
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* 4. Optimization Breakdown */}
      <section aria-label="Optimization breakdown" className="space-y-3">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Optimization Breakdown
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {report.savingsByLever.map((lever) => {
            const applicableCount = report.perLineBreakdown.filter((line) =>
              line.steps.some((s) => s.lever === lever.lever && s.applied)
            ).length;

            return (
              <Card
                key={lever.lever}
                className="border-border/70 flex flex-col justify-between rounded-xl"
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold">
                    {lever.label}
                  </CardTitle>
                  <p className="text-primary font-mono text-xl font-bold">
                    {formatUsd(lever.totalSavingsUsd)}
                  </p>
                  <p className="text-muted-foreground font-mono text-[11px]">
                    {lever.shareOfSavingsPct}% of savings · {applicableCount}{" "}
                    workload(s)
                  </p>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">
                    {STRATEGY_DESCRIPTIONS[lever.lever]}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. Expandable Workload Analysis Table */}
      <section aria-label="Workload analysis">
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">Workload Analysis</CardTitle>
            <CardDescription>
              Anonymized workload breakdown (private lead details excluded).
              Expand any row for step-by-step calculation details.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 sm:p-6 sm:pt-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-border/60 text-muted-foreground border-b">
                    <th className="px-4 py-3 font-medium">
                      Workload / Provider
                    </th>
                    <th className="px-4 py-3 font-medium">Current Model</th>
                    <th className="px-4 py-3 font-medium">Recommended Model</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Monthly Requests
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Current Cost
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Optimized Cost
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Savings
                    </th>
                    <th className="px-3 py-3 text-right font-medium">
                      <span className="sr-only">Expand</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border/50 divide-y">
                  {report.perLineBreakdown.map((line, idx) => {
                    const isExpanded = Boolean(expandedRowIds[line.lineId]);
                    const rawLine = workloads[idx];

                    return (
                      <Fragment key={line.lineId}>
                        <tr className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-semibold">{line.label}</p>
                            <p className="text-muted-foreground capitalize">
                              {line.baseline.provider}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {line.baseline.modelName}
                          </td>
                          <td className="text-primary px-4 py-3 font-mono font-medium">
                            {line.selectedModel.name}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {(
                              rawLine?.monthlyRequests ??
                              line.baseline.monthlyRequests
                            ).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {formatUsd(line.baseline.totalMonthlyCostUsd)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-medium">
                            {formatUsd(line.optimizedMonthlyCostUsd)}
                          </td>
                          <td className="text-primary px-4 py-3 text-right font-mono font-semibold">
                            {formatUsd(line.monthlySavingsUsd)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => toggleRow(line.lineId)}
                              aria-expanded={isExpanded}
                              aria-label={`Toggle details for ${line.label}`}
                              className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-md p-1.5"
                            >
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 transition-transform duration-200",
                                  isExpanded && "rotate-180"
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-muted/20">
                            <td colSpan={8} className="p-4">
                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                                {line.steps.map((step) => (
                                  <div
                                    key={step.lever}
                                    className={cn(
                                      "rounded-lg border p-2.5 text-xs",
                                      step.applied
                                        ? "border-primary/25 bg-primary/5"
                                        : "border-border/50 bg-background/50 opacity-75"
                                    )}
                                  >
                                    <p className="font-medium">{step.label}</p>
                                    <p className="text-primary mt-0.5 font-mono font-semibold">
                                      {step.applied
                                        ? `-${formatUsd(step.savingsUsd)}`
                                        : "$0.00"}
                                    </p>
                                    <p className="text-muted-foreground mt-1 text-[11px] leading-relaxed">
                                      {step.explanation}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 6. Recommendations ("Your Optimization Opportunities") */}
      {report.recommendedModels.length > 0 && (
        <section
          aria-label="Your optimization opportunities"
          className="space-y-3"
        >
          <h2 className="text-lg font-bold tracking-tight">
            Your Optimization Opportunities
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {report.recommendedModels.map((rec, idx) => (
              <Card
                key={rec.modelId}
                className={cn(
                  "flex flex-col justify-between rounded-xl",
                  idx === 0
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/70"
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Cpu
                        className={cn(
                          "h-4 w-4",
                          idx === 0 ? "text-primary" : "text-muted-foreground"
                        )}
                        aria-hidden="true"
                      />
                      <CardTitle className="text-sm">{rec.modelName}</CardTitle>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">
                      {rec.qualityTier}
                    </Badge>
                  </div>
                  <CardDescription className="capitalize">
                    {rec.provider}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-primary font-mono font-semibold">
                    Est. {formatUsd(rec.estimatedMonthlyCostUsd)}/mo · Saves{" "}
                    {formatUsd(rec.savingsVsCurrentUsd)}/mo
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    {rec.reason}
                  </p>
                  <p className="border-border/50 text-muted-foreground border-t pt-2 text-[11px] italic">
                    Trade-off: {rec.tradeOff}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Assumptions & Verified Pricing Sources */}
      <Card className="border-border/70 rounded-xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Info
              className="text-muted-foreground h-4 w-4"
              aria-hidden="true"
            />
            <CardTitle className="text-base">
              Calculation Assumptions &amp; Verified Sources
            </CardTitle>
          </div>
          <CardDescription>
            Pricing verified on {report.pricingVerifiedDate}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-xs leading-relaxed">
            {report.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 pt-2">
            {report.pricingSources.map((src) => (
              <a
                key={src.modelId}
                href={src.officialPricingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border-border hover:bg-muted/50 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition-colors"
              >
                <CheckCircle2
                  className="text-primary h-3 w-3"
                  aria-hidden="true"
                />
                <span>{src.modelName}</span>
                <ExternalLink
                  className="h-3 w-3 opacity-60"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 8. Report Footer */}
      <footer className="border-border/60 text-muted-foreground flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs sm:flex-row">
        <div className="flex items-center gap-2">
          <Sparkles className="text-primary h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-foreground font-semibold">TokenWise</span>
          <span>· AI Infrastructure Cost Intelligence</span>
        </div>
        <p>
          Deterministic analysis · Private lead details omitted from public view
        </p>
      </footer>
    </div>
  );
}
