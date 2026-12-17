"use client";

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
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ExternalLink,
  Info,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type { OptimizationReport } from "@/lib/calculations/types";
import type { WorkloadLine } from "@/lib/validations/workload";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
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
  report: OptimizationReport;
  lines?: readonly WorkloadLine[];
  readOnly?: boolean;
}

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
}: OptimizationResultsProps) {
  const chartData = report.perLineBreakdown.map((line) => ({
    name: line.label,
    currentCost: Number(line.baseline.totalMonthlyCostUsd.toFixed(2)),
    optimizedCost: Number(line.optimizedMonthlyCostUsd.toFixed(2)),
  }));

  const strategyChartData = report.savingsByLever.map((l) => ({
    strategy: l.label.replace("Meterline ", ""),
    savingsUsd: l.totalSavingsUsd,
  }));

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
    <section
      aria-label="Cost optimization results"
      className="animate-fade-in-up space-y-6 pt-4"
    >
      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <CardDescription>Current Monthly Cost</CardDescription>
            <CardTitle className="font-mono text-2xl">
              <AnimatedNumber value={report.currentMonthlyCostUsd} prefix="$" />
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/70">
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

        <Card className="border-primary/35 bg-primary/10">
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
              {report.savingsPercentage}% reduction
            </Badge>
          </CardContent>
        </Card>

        <Card className="border-primary/35 bg-primary/10">
          <CardHeader className="pb-2">
            <CardDescription className="text-primary font-medium">
              Projected Annual Savings
            </CardDescription>
            <CardTitle className="text-primary font-mono text-2xl">
              <AnimatedNumber value={report.annualSavingsUsd} prefix="$" />
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Prominent Savings Comparison Bar */}
      <Card className="border-border/70">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              Current vs. Optimized Spend Comparison
            </CardTitle>
            <Badge variant="outline" className="font-mono text-xs">
              {report.savingsPercentage}% net reduction
            </Badge>
          </div>
          <CardDescription>{report.honestResultMessage}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Baseline Spend</span>
              <span className="font-mono font-medium">
                {formatUsd(report.currentMonthlyCostUsd)}/mo
              </span>
            </div>
            <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
              <div className="bg-muted-foreground/50 h-full w-full rounded-full" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-primary font-medium">Optimized Spend</span>
              <span className="text-primary font-mono font-semibold">
                {formatUsd(report.optimizedMonthlyCostUsd)}/mo
              </span>
            </div>
            <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${optimizedRatioPct}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Honest Result & Committed Capacity Banners */}
      <div
        role="status"
        className={
          report.status === "already_optimized"
            ? "border-border bg-muted/40 flex items-start gap-3 rounded-xl border p-4 text-sm"
            : "border-primary/30 bg-primary/10 text-foreground flex items-start gap-3 rounded-xl border p-4 text-sm"
        }
      >
        {report.suggestPriceDropAlerts ? (
          <Bell className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <TrendingDown
            className="text-primary mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
        )}
        <p>{report.honestResultMessage}</p>
      </div>

      {report.highlightCommittedCapacity && (
        <div className="border-primary/30 bg-primary/5 flex items-start gap-3 rounded-xl border p-4 text-sm">
          <Building2
            className="text-primary mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">
              Meterline Committed Capacity Highlight (&gt; $1,000/mo savings)
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Because your workload has substantial optimization potential,
              Meterline&apos;s assumed 20% committed capacity discount is
              included as Step 6 (assignment assumption, not a verified provider
              rate).
            </p>
          </div>
        </div>
      )}

      {/* Interactive Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">Monthly Cost Comparison</CardTitle>
            <CardDescription>
              Baseline vs. sequentially optimized monthly cost per workload.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-64 w-full"
              role="img"
              aria-label="Bar chart comparing current versus optimized monthly spend per workload"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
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
                    dataKey="currentCost"
                    name="Current"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="optimizedCost"
                    name="Optimized"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              Savings by Optimization Strategy
            </CardTitle>
            <CardDescription>
              Non-overlapping monthly USD savings by sequential lever.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="h-64 w-full"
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
      </div>

      {/* Per-Line Workload Breakdown */}
      {report.perLineBreakdown.length > 0 && (
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              Workload-Level Cost Breakdown
            </CardTitle>
            <CardDescription>
              Provider, current model, recommended model, and step-by-step
              savings per workload.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.perLineBreakdown.map((line) => (
              <div
                key={line.lineId}
                className="border-border/70 bg-muted/20 space-y-3 rounded-xl border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{line.label}</p>
                    <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="capitalize">
                        {line.baseline.provider}
                      </span>
                      <span>·</span>
                      <span className="font-mono">
                        {line.baseline.modelName}
                      </span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      <span className="text-primary font-mono font-medium">
                        {line.selectedModel.name}
                      </span>
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs">
                    <p>
                      {formatUsd(line.baseline.totalMonthlyCostUsd)} &rarr;{" "}
                      <span className="text-primary font-semibold">
                        {formatUsd(line.optimizedMonthlyCostUsd)}
                      </span>
                    </p>
                    <p className="text-primary font-medium">
                      Saves {formatUsd(line.monthlySavingsUsd)}/mo
                    </p>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {line.steps.map((step) => (
                    <div
                      key={step.lever}
                      className={cn(
                        "rounded-lg border p-2.5 text-xs",
                        step.applied
                          ? "border-primary/25 bg-primary/5"
                          : "border-border/50 bg-background/50 opacity-70"
                      )}
                    >
                      <p className="font-medium">{step.label}</p>
                      <p className="text-primary mt-0.5 font-mono font-semibold">
                        {step.applied
                          ? `-${formatUsd(step.savingsUsd)}`
                          : "$0.00"}
                      </p>
                      <p className="text-muted-foreground mt-1 line-clamp-2 text-[11px]">
                        {step.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Top Recommended Models */}
      {report.recommendedModels.length > 0 && (
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              Top 3 Recommended Model Options
            </CardTitle>
            <CardDescription>
              Eligible alternatives matching your quality requirement and
              context window.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {report.recommendedModels.map((rec, idx) => (
              <div
                key={rec.modelId}
                className={cn(
                  "space-y-2 rounded-xl border p-4",
                  idx === 0
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/70"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {idx === 0 && (
                      <Sparkles
                        className="text-primary h-3.5 w-3.5"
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
                {idx === 0 && (
                  <Badge className="bg-primary text-primary-foreground text-[10px]">
                    Recommended
                  </Badge>
                )}
                <p className="text-primary font-mono text-xs font-medium">
                  Est. {formatUsd(rec.estimatedMonthlyCostUsd)}/mo (saves{" "}
                  {formatUsd(rec.savingsVsCurrentUsd)})
                </p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {rec.reason}
                </p>
                <p className="text-muted-foreground text-[11px] italic">
                  Trade-off: {rec.tradeOff}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Assumptions & Pricing Sources */}
      <Card className="border-border/70">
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
        <LeadCaptureCard lines={lines} />
      )}
    </section>
  );
}
