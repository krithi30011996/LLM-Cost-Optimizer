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
  Bell,
  Building2,
  CheckCircle2,
  ExternalLink,
  Info,
  TrendingDown,
} from "lucide-react";
import type { OptimizationReport } from "@/lib/calculations/types";
import type { WorkloadLine } from "@/lib/validations/workload";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LeadCaptureCard } from "@/components/results/lead-capture-card";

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

  return (
    <section aria-label="Cost optimization results" className="space-y-6 pt-4">
      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <CardDescription>Current Monthly Cost</CardDescription>
            <CardTitle className="font-mono text-2xl">
              {formatUsd(report.currentMonthlyCostUsd)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-border/70">
          <CardHeader className="pb-2">
            <CardDescription>Optimized Monthly Cost</CardDescription>
            <CardTitle className="font-mono text-2xl">
              {formatUsd(report.optimizedMonthlyCostUsd)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-2">
            <CardDescription>Monthly Savings</CardDescription>
            <CardTitle className="font-mono text-2xl text-emerald-700 dark:text-emerald-300">
              {formatUsd(report.monthlySavingsUsd)}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Badge variant="secondary" className="font-mono text-xs">
              {report.savingsPercentage}% reduction
            </Badge>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-2">
            <CardDescription>Projected Annual Savings</CardDescription>
            <CardTitle className="font-mono text-2xl text-emerald-700 dark:text-emerald-300">
              {formatUsd(report.annualSavingsUsd)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Honest Result & Committed Capacity Banners */}
      <div
        role="status"
        className={
          report.status === "already_optimized"
            ? "border-border bg-muted/40 flex items-start gap-3 rounded-xl border p-4 text-sm"
            : "flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-200"
        }
      >
        {report.suggestPriceDropAlerts ? (
          <Bell className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <TrendingDown
            className="mt-0.5 h-4 w-4 shrink-0"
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

      {/* Chart + Lever Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              Monthly Spend by Workload
            </CardTitle>
            <CardDescription>
              Baseline vs. sequentially optimized monthly cost (USD).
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
              Savings by Optimization Lever
            </CardTitle>
            <CardDescription>
              Non-overlapping savings computed sequentially.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.savingsByLever.map((lever) => (
              <div
                key={lever.lever}
                className="border-border/50 flex items-center justify-between border-b pb-2.5 last:border-none last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium">{lever.label}</p>
                  <p className="text-muted-foreground text-xs">
                    {lever.shareOfSavingsPct}% of total savings
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold">
                  {formatUsd(lever.totalSavingsUsd)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recommended Models */}
      {report.recommendedModels.length > 0 && (
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-base">
              Top Recommended Alternative Models
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {report.recommendedModels.map((rec) => (
              <div
                key={rec.modelId}
                className="border-border/70 space-y-2 rounded-lg border p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{rec.modelName}</span>
                  <Badge variant="outline" className="text-xs">
                    {rec.qualityTier}
                  </Badge>
                </div>
                <p className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-300">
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
                  className="h-3 w-3 text-emerald-600"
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
