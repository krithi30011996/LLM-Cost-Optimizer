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
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Clearly marked illustrative sample dataset used strictly for UI preview on the
 * landing page. Real cost engine calculations are intentionally deferred to Phase 3.
 */
const SAMPLE_WORKLOAD_ILLUSTRATION = [
  {
    workload: "Support Chat",
    baselineSample: 4200,
    optimizedSample: 1950,
  },
  {
    workload: "Doc Extraction",
    baselineSample: 2800,
    optimizedSample: 980,
  },
  {
    workload: "RAG / Q&A",
    baselineSample: 3500,
    optimizedSample: 1620,
  },
  {
    workload: "Nightly Summaries",
    baselineSample: 1900,
    optimizedSample: 760,
  },
];

export function ExampleSavingsChart() {
  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg">
              Illustrative Monthly Spend Comparison
            </CardTitle>
            <Badge variant="secondary" className="font-normal">
              Sample Illustration
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Representative example showing how model tiering, prompt caching,
            and async batching can reshape spend across workload types.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="h-72 w-full"
          role="img"
          aria-label="Bar chart showing illustrative sample monthly spend before and after workload optimization"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={SAMPLE_WORKLOAD_ILLUSTRATION}
              margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                className="stroke-border/60"
              />
              <XAxis
                dataKey="workload"
                tickLine={false}
                axisLine={false}
                fontSize={12}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={12}
                tickFormatter={(value: number) => `$${value.toLocaleString()}`}
              />
              <Tooltip
                formatter={(value) => [
                  `$${Number(value ?? 0).toLocaleString()} / mo (sample)`,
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
                dataKey="baselineSample"
                name="Sample Baseline"
                fill="var(--chart-4)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="optimizedSample"
                name="Sample Optimized"
                fill="var(--chart-1)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-muted-foreground mt-4 flex items-center gap-1.5 text-xs">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Illustrative sample values only. Actual cost modeling and provider
            recommendations will be computed by the Phase 3 engine.
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
