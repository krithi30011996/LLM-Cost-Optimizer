"use client";

import { useState } from "react";
import { ArrowDownRight, Layers, Sparkles } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface IllustrativeScenario {
  id: string;
  label: string;
  currentMonthly: number;
  optimizedMonthly: number;
  savingsPct: number;
  levers: Array<{ name: string; sharePct: number }>;
}

/**
 * Clearly labeled illustrative scenarios for the landing page hero preview.
 * Actual cost calculations run exclusively in the deterministic engine on /analyze.
 */
const ILLUSTRATIVE_SCENARIOS: readonly IllustrativeScenario[] = [
  {
    id: "saas-rag",
    label: "Support + RAG",
    currentMonthly: 12400,
    optimizedMonthly: 5820,
    savingsPct: 53,
    levers: [
      { name: "Model Tiering", sharePct: 42 },
      { name: "Prompt Caching", sharePct: 28 },
      { name: "Routing + Batch", sharePct: 30 },
    ],
  },
  {
    id: "classification",
    label: "Nightly Batch",
    currentMonthly: 6800,
    optimizedMonthly: 1970,
    savingsPct: 71,
    levers: [
      { name: "Economy Model", sharePct: 55 },
      { name: "24h Batch API", sharePct: 35 },
      { name: "Prefix Cache", sharePct: 10 },
    ],
  },
  {
    id: "coding",
    label: "Code Copilot",
    currentMonthly: 18500,
    optimizedMonthly: 10360,
    savingsPct: 44,
    levers: [
      { name: "Prefix Caching", sharePct: 48 },
      { name: "Simple Routing", sharePct: 32 },
      { name: "Capacity Tier", sharePct: 20 },
    ],
  },
];

export function HeroPreview() {
  const [selectedId, setSelectedId] = useState<string>("saas-rag");
  const scenario =
    ILLUSTRATIVE_SCENARIOS.find((s) => s.id === selectedId) ??
    ILLUSTRATIVE_SCENARIOS[0]!;

  const potentialSavings = scenario.currentMonthly - scenario.optimizedMonthly;

  return (
    <div className="border-border/80 bg-card/90 relative rounded-2xl border p-5 shadow-2xl shadow-black/25 backdrop-blur-sm sm:p-6">
      <div className="border-border/60 flex flex-wrap items-center justify-between gap-2 border-b pb-4">
        <div className="flex items-center gap-2">
          <div className="bg-primary/15 text-primary flex h-7 w-7 items-center justify-center rounded-md">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold">Cost Intelligence Preview</p>
            <p className="text-muted-foreground text-[11px]">
              Illustrative sample values only
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="border-primary/30 bg-primary/10 text-primary text-[11px] font-medium"
        >
          Sample Illustration
        </Badge>
      </div>

      {/* Scenario Switcher */}
      <div
        role="tablist"
        aria-label="Illustrative workload scenarios"
        className="bg-muted/60 mt-4 grid grid-cols-3 gap-1 rounded-lg p-1"
      >
        {ILLUSTRATIVE_SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(item.id)}
              className={cn(
                "rounded-md px-2 py-1.5 text-xs font-medium transition-all",
                active
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* KPI Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="border-border/60 bg-background/60 rounded-xl border p-3">
          <p className="text-muted-foreground text-[11px]">Current Monthly</p>
          <p className="mt-1 font-mono text-lg font-semibold sm:text-xl">
            <AnimatedNumber
              value={scenario.currentMonthly}
              prefix="$"
              decimals={0}
            />
          </p>
        </div>

        <div className="border-border/60 bg-background/60 rounded-xl border p-3">
          <p className="text-muted-foreground text-[11px]">Optimized</p>
          <p className="mt-1 font-mono text-lg font-semibold sm:text-xl">
            <AnimatedNumber
              value={scenario.optimizedMonthly}
              prefix="$"
              decimals={0}
            />
          </p>
        </div>

        <div className="border-primary/30 bg-primary/10 col-span-2 rounded-xl border p-3 sm:col-span-1">
          <p className="text-primary text-[11px] font-medium">Sample Savings</p>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-primary font-mono text-lg font-bold sm:text-xl">
              <AnimatedNumber
                value={potentialSavings}
                prefix="$"
                decimals={0}
              />
            </span>
            <span className="text-primary inline-flex items-center gap-0.5 font-mono text-xs font-semibold">
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              <AnimatedNumber
                value={scenario.savingsPct}
                suffix="%"
                decimals={0}
              />
            </span>
          </div>
        </div>
      </div>

      {/* Visual Comparison Bars */}
      <div className="mt-5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Baseline Spend</span>
            <span className="font-mono font-medium">
              ${scenario.currentMonthly.toLocaleString()}/mo
            </span>
          </div>
          <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
            <div className="bg-muted-foreground/50 h-full w-full rounded-full transition-all duration-500" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-primary font-medium">
              Sequentially Optimized
            </span>
            <span className="text-primary font-mono font-semibold">
              ${scenario.optimizedMonthly.toLocaleString()}/mo
            </span>
          </div>
          <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500"
              style={{ width: `${100 - scenario.savingsPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lever Pills */}
      <div className="border-border/60 mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
        <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px]">
          <Sparkles className="text-primary h-3 w-3" aria-hidden="true" />
          Non-overlapping pipeline
        </span>
        <div className="flex flex-wrap gap-1.5">
          {scenario.levers.map((l) => (
            <span
              key={l.name}
              className="border-border/70 bg-background/70 rounded-md border px-2 py-0.5 font-mono text-[10px]"
            >
              {l.name} · {l.sharePct}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
