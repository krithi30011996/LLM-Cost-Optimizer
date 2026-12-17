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
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cpu,
  ExternalLink,
  Info,
  Layers,
  Pencil,
  Share2,
  Sparkles,
} from "lucide-react";
import type {
  OptimizationLeverId,
  OptimizationReport,
} from "@/lib/calculations/types";
import type { WorkloadLine } from "@/lib/validations/workload";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LeadCaptureCard } from "@/components/results/lead-capture-card";
import { cn } from "@/lib/utils";

interface OptimizationResultsProps {
  report: OptimizationReport | null;
  lines?: readonly WorkloadLine[];
  readOnly?: boolean;
  generatedAt?: string;
  onEditWorkloads?: () => void;
}

const STRATEGY_DESCRIPTIONS: Record<OptimizationLeverId, string> = {
  model_downgrade:
    "Routes each workload to the lowest-cost eligible model that satisfies its quality floor and context window.",
  prompt_caching:
    "Applies provider-specific cache read discounts and write fees to repeated system/context prefixes.",
  batch_processing:
    "Applies asynchronous 24-hour Batch API discounts strictly to traffic marked as latency-tolerant.",
  routing_optimization:
    "Splits remaining real-time traffic, routing simpler requests to a smaller model while preserving complex queries.",
  committed_capacity:
    "Applies Meterline's assumed flat 20% committed capacity discount to remaining eligible spend (assignment assumption).",
};

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function OptimizationResults({
  report,
  lines,
  readOnly = false,
  generatedAt,
  onEditWorkloads,
}: OptimizationResultsProps) {
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>(
    {}
  );

  if (!report || report.perLineBreakdown.length === 0) {
    return (
      <Card className="border-border border-dashed">
        <CardHeader className="text-center">
          <CardTitle className="text-base">
            No Optimization Results Yet
          </CardTitle>
          <CardDescription>
            Confirm at least one valid workload to generate your deterministic
            cost optimization report.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pb-8">
          <Link
            href="/analyze"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            Go to Workload Analyzer
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  const toggleRow = (lineId: string) => {
    setExpandedRowIds((prev) => ({
      ...prev,
      [lineId]: !prev[lineId],
    }));
  };

  const overallComparisonData = [
    {
      label: "Monthly Total",
      currentCost: report.currentMonthlyCostUsd,
      optimizedCost: report.optimizedMonthlyCostUsd,
    },
  ];

  const workloadChartData = report.perLineBreakdown.map((line) => ({
    name: line.label,
    currentCost: Number(line.baseline.totalMonthlyCostUsd.toFixed(2)),
    optimizedCost: Number(line.optimizedMonthlyCostUsd.toFixed(2)),
  }));

  const strategyChartData = report.savingsByLever.map((l) => ({
    strategy: l.label.replace("Meterline ", ""),
    savingsUsd: l.totalSavingsUsd,
  }));

  const modelComparisonData = [
    {
      model: "Current Baseline",
      monthlyCost: report.currentMonthlyCostUsd,
    },
    ...report.recommendedModels.map((m) => ({
      model: m.modelName,
      monthlyCost: Number(m.estimatedMonthlyCostUsd.toFixed(2)),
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

  const displayDate = generatedAt ?? report.pricingVerifiedDate;

  return (
    <section
      aria-label="Cost optimization results"
      className="animate-fade-in-up space-y-6 pt-4"
    >
      {/* 1. Results Header */}
      <div className="border-border/70 bg-card flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="border-primary/20 bg-primary/10 text-primary rounded-md border"
            >
              Optimization Report
            </Badge>
            <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {displayDate}
            </span>
            <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {report.perLineBreakdown.length} workload(s) analyzed
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
            Your AI Cost Optimization Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {onEditWorkloads ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onEditWorkloads}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Workloads
            </Button>
          ) : (
            <Link
              href="/analyze"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5"
              )}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Workloads
            </Link>
          )}

          {!readOnly && (
            <a
              href="#save-report"
              className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share Report
            </a>
          )}
        </div>
      </div>

      {/* 2. Key Metrics (4 KPI Cards) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70 rounded-xl">
          <CardHeader className="pb-2">
            <CardDescription>Current Monthly Cost</CardDescription>
            <CardTitle className="font-mono text-2xl">
              <AnimatedNumber value={report.currentMonthlyCostUsd} prefix="$" />
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/70 rounded-xl">
          <CardHeader className="pb-2">
            <CardDescription>Optimized Monthly Cost</CardDescription>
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

      {/* 3. Savings Overview & Special States */}
      <Card className="border-border/70 rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Savings Overview</CardTitle>
            <Badge variant="outline" className="font-mono text-xs">
              {formatUsd(report.monthlySavingsUsd)}/mo saved (
              {report.savingsPercentage}%)
            </Badge>
          </div>
          <CardDescription>{report.honestResultMessage}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Current Spending</span>
              <span className="font-mono font-medium">
                {formatUsd(report.currentMonthlyCostUsd)}/mo
              </span>
            </div>
            <div className="bg-muted h-2.5 w-full overflow-hidden rounded-sm">
              <div className="bg-muted-foreground/45 h-full w-full rounded-sm" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-primary font-medium">
                Optimized Spending
              </span>
              <span className="text-primary font-mono font-semibold">
                {formatUsd(report.optimizedMonthlyCostUsd)}/mo
              </span>
            </div>
            <div className="bg-muted h-2.5 w-full overflow-hidden rounded-sm">
              <div
                className="bg-primary h-full rounded-sm transition-all duration-500"
                style={{ width: `${optimizedRatioPct}%` }}
              />
            </div>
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
              <div>
                <p className="font-medium">
                  Meterline Committed Capacity Highlight (&gt; $1,000/mo
                  savings)
                </p>
                <p className="text-muted-foreground mt-0.5">
                  Because your workload has substantial optimization potential,
                  Meterline&apos;s assumed 20% committed capacity discount is
                  included as Step 6 (assignment assumption, not a verified
                  provider rate).
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Interactive Charts (4 Recharts Visualizations) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1: Current vs Optimized Monthly Cost */}
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">
              Current vs. Optimized Monthly Cost
            </CardTitle>
            <CardDescription>
              Aggregate monthly spend before and after sequential optimization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-60 w-full"
              role="img"
              aria-label="Bar chart comparing aggregate current vs optimized monthly cost"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overallComparisonData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis dataKey="label" tickLine={false} fontSize={12} />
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
                    dataKey="currentCost"
                    name="Current Spend"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="optimizedCost"
                    name="Optimized Spend"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Savings by Optimization Strategy */}
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">
              Savings by Optimization Strategy
            </CardTitle>
            <CardDescription>
              Non-overlapping monthly savings returned by each sequential lever.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-60 w-full"
              role="img"
              aria-label="Bar chart of monthly savings by optimization strategy"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={strategyChartData}
                  layout="vertical"
                  margin={{ left: 16, right: 16 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    className="stroke-border/60"
                  />
                  <XAxis
                    type="number"
                    tickLine={false}
                    fontSize={12}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="strategy"
                    tickLine={false}
                    fontSize={11}
                    width={130}
                  />
                  <Tooltip
                    formatter={(val) => [
                      formatUsd(Number(val ?? 0)),
                      "Monthly Savings",
                    ]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--card)",
                      color: "var(--card-foreground)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="savingsUsd"
                    name="Savings"
                    fill="var(--chart-1)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 3: Workload-Level Spending Breakdown */}
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">
              Workload-Level Spending Breakdown
            </CardTitle>
            <CardDescription>
              Baseline vs. optimized cost across each individual workload line.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-60 w-full"
              role="img"
              aria-label="Bar chart comparing baseline vs optimized monthly spend per workload"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis dataKey="name" tickLine={false} fontSize={11} />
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
                    dataKey="currentCost"
                    name="Current"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="optimizedCost"
                    name="Optimized"
                    fill="var(--chart-2)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 4: Model Comparison Visualization */}
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">Model Cost Comparison</CardTitle>
            <CardDescription>
              Current baseline spend vs. top eligible alternative models.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-60 w-full"
              role="img"
              aria-label="Bar chart comparing current baseline cost with recommended model costs"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelComparisonData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis dataKey="model" tickLine={false} fontSize={11} />
                  <YAxis
                    tickLine={false}
                    fontSize={12}
                    tickFormatter={(v: number) => `$${v}`}
                  />
                  <Tooltip
                    formatter={(val) => [
                      formatUsd(Number(val ?? 0)),
                      "Est. Monthly Cost",
                    ]}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--card)",
                      color: "var(--card-foreground)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="monthlyCost"
                    name="Monthly Cost"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 5. Workload Breakdown Table with Expandable Rows */}
      <Card className="border-border/70 rounded-xl">
        <CardHeader>
          <CardTitle className="text-base">Workload Breakdown</CardTitle>
          <CardDescription>
            Click any workload row to inspect its sequential optimization steps.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-border/60 text-muted-foreground border-b">
                  <th className="px-4 py-3 font-medium">Workload / Provider</th>
                  <th className="px-4 py-3 font-medium">Current Model</th>
                  <th className="px-4 py-3 font-medium">Recommended Model</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Current Cost
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Optimized Cost
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Monthly Savings
                  </th>
                  <th className="px-4 py-3 font-medium">Recommendation</th>
                  <th className="px-3 py-3 text-right font-medium">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border/50 divide-y">
                {report.perLineBreakdown.map((line) => {
                  const isExpanded = Boolean(expandedRowIds[line.lineId]);
                  const firstRec = line.topRecommendations[0];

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
                          {formatUsd(line.baseline.totalMonthlyCostUsd)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium">
                          {formatUsd(line.optimizedMonthlyCostUsd)}
                        </td>
                        <td className="text-primary px-4 py-3 text-right font-mono font-semibold">
                          {formatUsd(line.monthlySavingsUsd)}
                        </td>
                        <td className="text-muted-foreground max-w-[220px] px-4 py-3">
                          {firstRec
                            ? firstRec.reason
                            : `Retain ${line.selectedModel.name} with caching/batching levers.`}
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
                        <tr
                          key={`${line.lineId}-details`}
                          className="bg-muted/20"
                        >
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

      {/* 6. Model Recommendations (Top 3) */}
      {report.recommendedModels.length > 0 && (
        <Card className="border-border/70 rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">
              Top 3 Recommended Model Options
            </CardTitle>
            <CardDescription>
              Eligible alternatives matching your quality tier and context
              window.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {report.recommendedModels.map((rec, idx) => (
              <div
                key={rec.modelId}
                className={cn(
                  "flex flex-col justify-between space-y-3 rounded-xl border p-4",
                  idx === 0
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/70"
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {idx === 0 ? (
                        <Sparkles
                          className="text-primary h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Cpu
                          className="text-muted-foreground h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-sm font-semibold">
                        {rec.modelName}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">
                      {rec.qualityTier}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground text-xs capitalize">
                      {rec.provider}
                    </span>
                    {idx === 0 && (
                      <Badge className="bg-primary text-primary-foreground text-[10px]">
                        Recommended
                      </Badge>
                    )}
                  </div>

                  <p className="text-primary font-mono text-xs font-medium">
                    Est. {formatUsd(rec.estimatedMonthlyCostUsd)}/mo · Saves{" "}
                    {formatUsd(rec.savingsVsCurrentUsd)}/mo
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {rec.reason}
                  </p>
                </div>

                <p className="border-border/50 text-muted-foreground border-t pt-2 text-[11px] italic">
                  Trade-off: {rec.tradeOff}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 7. Optimization Strategies Breakdown */}
      <Card className="border-border/70 rounded-xl">
        <CardHeader>
          <CardTitle className="text-base">
            Optimization Strategies (Sequential Pipeline)
          </CardTitle>
          <CardDescription>
            Each strategy operates strictly on remaining applicable spend to
            prevent double-counting.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {report.savingsByLever.map((lever) => (
            <div
              key={lever.lever}
              className="border-border/70 bg-muted/20 flex flex-col justify-between rounded-xl border p-3.5"
            >
              <div>
                <p className="text-xs font-semibold">{lever.label}</p>
                <p className="text-primary mt-1 font-mono text-lg font-bold">
                  {formatUsd(lever.totalSavingsUsd)}
                </p>
                <p className="text-muted-foreground font-mono text-[11px]">
                  {lever.shareOfSavingsPct}% of total savings
                </p>
              </div>
              <p className="text-muted-foreground mt-2 text-[11px] leading-relaxed">
                {STRATEGY_DESCRIPTIONS[lever.lever]}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Assumptions & Verified Sources */}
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

      {/* Lead Capture */}
      {!readOnly && lines && lines.length > 0 && (
        <div id="save-report" className="scroll-mt-20">
          <LeadCaptureCard lines={lines} />
        </div>
      )}
    </section>
  );
}
