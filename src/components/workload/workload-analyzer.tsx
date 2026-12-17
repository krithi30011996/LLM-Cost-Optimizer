"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from "lucide-react";
import { calculateMonthlyCost } from "@/lib/calculations/costCalculationService";
import type { OptimizationReport } from "@/lib/calculations/types";
import type { AiExtractionResponse } from "@/lib/validations/ai-intake";
import {
  WorkloadFormSchema,
  createDefaultWorkloadLine,
  type WorkloadFormValues,
  type WorkloadLine,
} from "@/lib/validations/workload";
import type { ApiResponse } from "@/types";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OptimizationResults } from "@/components/results/optimization-results";
import { AiIntakePanel } from "@/components/workload/ai-intake-panel";
import {
  WorkloadLineCard,
  type WorkloadLineErrors,
} from "@/components/workload/workload-line-card";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "tokenwise:workload-form:v1";

const INITIAL_FORM_STATE: WorkloadFormValues = {
  lines: [createDefaultWorkloadLine(1)],
};

function isValidStoredForm(raw: unknown): raw is WorkloadFormValues {
  if (!raw || typeof raw !== "object" || !("lines" in raw)) {
    return false;
  }
  const candidate = raw as { lines?: unknown };
  if (!Array.isArray(candidate.lines)) {
    return false;
  }
  return candidate.lines.every(
    (item) => typeof item === "object" && item !== null && "id" in item
  );
}

type InputMode = "both" | "ai" | "manual";

export function WorkloadAnalyzer() {
  const {
    value: formState,
    setValue: setFormState,
    resetValue: resetStoredForm,
    isHydrated,
  } = useLocalStorage<WorkloadFormValues>(
    STORAGE_KEY,
    INITIAL_FORM_STATE,
    isValidStoredForm
  );

  const [inputMode, setInputMode] = useState<InputMode>("both");
  const [lineErrors, setLineErrors] = useState<
    Record<string, WorkloadLineErrors>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [optimizationReport, setOptimizationReport] =
    useState<OptimizationReport | null>(null);
  const [confirmedLines, setConfirmedLines] = useState<WorkloadLine[]>([]);

  const hasUnconfirmedAiLines = useMemo(
    () => formState.lines.some((l) => l.aiMeta && !l.aiMeta.confirmed),
    [formState.lines]
  );

  const totals = useMemo(() => {
    let totalRequests = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let estimatedMonthlyUsd = 0;
    let hasValidCost = formState.lines.length > 0;

    for (const line of formState.lines) {
      const reqs = Number.isFinite(line.monthlyRequests)
        ? Math.max(0, line.monthlyRequests)
        : 0;
      const inTok = Number.isFinite(line.avgInputTokens)
        ? Math.max(0, line.avgInputTokens)
        : 0;
      const outTok = Number.isFinite(line.avgOutputTokens)
        ? Math.max(0, line.avgOutputTokens)
        : 0;

      totalRequests += reqs;
      totalInputTokens += reqs * inTok;
      totalOutputTokens += reqs * outTok;

      try {
        estimatedMonthlyUsd += calculateMonthlyCost(line).totalMonthlyCostUsd;
      } catch {
        hasValidCost = false;
      }
    }

    return {
      totalRequests,
      totalInputTokens,
      totalOutputTokens,
      estimatedMonthlyUsd: hasValidCost ? estimatedMonthlyUsd : null,
    };
  }, [formState.lines]);

  const handleAiExtracted = (extraction: AiExtractionResponse) => {
    setLineErrors({});
    setFormError(null);
    setConfirmedAt(null);
    setOptimizationReport(null);
    setAiSummary(extraction.summary ?? null);

    const mappedLines: WorkloadLine[] = extraction.workloads.map((item, i) => ({
      id: `wl-ai-${Date.now()}-${i}`,
      label: item.label,
      provider: item.provider,
      model: item.model,
      monthlyRequests: item.monthlyRequests ?? Number.NaN,
      avgInputTokens: item.avgInputTokens ?? Number.NaN,
      avgOutputTokens: item.avgOutputTokens ?? Number.NaN,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPct: item.repeatedPrefixPct ?? Number.NaN,
      batchablePct: item.batchablePct ?? Number.NaN,
      aiMeta: {
        inferredFields: item.inferredFields,
        uncertainFields: item.uncertainFields,
        confirmed: false,
      },
    }));

    setFormState({ lines: mappedLines });
    if (inputMode === "ai") {
      setInputMode("both");
    }
  };

  const handleAddLine = () => {
    setConfirmedAt(null);
    setFormError(null);
    setOptimizationReport(null);
    setFormState((prev) => ({
      lines: [...prev.lines, createDefaultWorkloadLine(prev.lines.length + 1)],
    }));
  };

  const handleUpdateLine = (id: string, updated: WorkloadLine) => {
    setConfirmedAt(null);
    setFormError(null);
    setOptimizationReport(null);
    setLineErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setFormState((prev) => ({
      lines: prev.lines.map((line) => (line.id === id ? updated : line)),
    }));
  };

  const handleRemoveLine = (id: string) => {
    setConfirmedAt(null);
    setFormError(null);
    setOptimizationReport(null);
    setLineErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setFormState((prev) => ({
      lines: prev.lines.filter((line) => line.id !== id),
    }));
  };

  const handleReset = () => {
    setLineErrors({});
    setFormError(null);
    setConfirmedAt(null);
    setAiSummary(null);
    setOptimizationReport(null);
    resetStoredForm();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);
    setLineErrors({});
    setConfirmedAt(null);

    try {
      const result = WorkloadFormSchema.safeParse(formState);
      if (!result.success) {
        const nextLineErrors: Record<string, WorkloadLineErrors> = {};
        let topLevelError: string | null = null;

        for (const issue of result.error.issues) {
          if (issue.path[0] === "lines" && typeof issue.path[1] === "number") {
            const lineIndex = issue.path[1];
            const targetLine = formState.lines[lineIndex];
            const field = issue.path[2] as keyof WorkloadLine | undefined;
            if (targetLine && field) {
              nextLineErrors[targetLine.id] = {
                ...nextLineErrors[targetLine.id],
                [field]: issue.message,
              };
            }
          } else {
            topLevelError = issue.message;
          }
        }

        setLineErrors(nextLineErrors);
        setFormError(
          topLevelError ??
            "Please complete and fix all highlighted workload fields before confirming."
        );
        return;
      }

      const nextConfirmedLines = formState.lines.map((line) =>
        line.aiMeta
          ? {
              ...line,
              aiMeta: {
                ...line.aiMeta,
                uncertainFields: [],
                confirmed: true,
              },
            }
          : line
      );

      setFormState({ lines: nextConfirmedLines });
      setConfirmedLines(result.data.lines);
      setConfirmedAt(new Date().toLocaleTimeString());

      try {
        const res = await fetch("/api/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: result.data.lines }),
        });
        if (res.ok) {
          const payload = (await res.json()) as ApiResponse<OptimizationReport>;
          if (payload.data) {
            setOptimizationReport(payload.data);
          }
        }
      } catch {
        // Confirmation still succeeds; results panel is omitted if /api/optimize is unreachable
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <Card className="border-border/70">
        <CardContent className="flex items-center justify-center gap-3 py-16">
          <Loader2
            className="text-muted-foreground h-5 w-5 animate-spin"
            aria-hidden="true"
          />
          <span className="text-muted-foreground text-sm">
            Restoring your saved workload profile...
          </span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Input Method Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Workload input method"
          className="bg-muted/60 border-border/60 inline-flex rounded-lg border p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "both"}
            onClick={() => setInputMode("both")}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              inputMode === "both"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            All Views
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "ai"}
            onClick={() => setInputMode("ai")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              inputMode === "ai"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            AI Description
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "manual"}
            onClick={() => setInputMode("manual")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              inputMode === "manual"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Manual Entry
          </button>
        </div>

        <span className="text-muted-foreground text-xs">
          Auto-saved locally in your browser
        </span>
      </div>

      {inputMode !== "manual" && (
        <AiIntakePanel onExtracted={handleAiExtracted} />
      )}

      {inputMode !== "ai" && (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* AI Review Banner */}
          {hasUnconfirmedAiLines && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-medium">
                  Review and confirm AI-extracted workloads
                </p>
                <p className="text-xs opacity-90">
                  {aiSummary ? `${aiSummary} ` : ""}
                  Fields marked &ldquo;Inferred&rdquo; were deduced from
                  context, and fields marked &ldquo;Needs confirmation&rdquo;
                  require your input. Edit, add, or remove lines below, then
                  click <strong>Confirm &amp; Validate Workload</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Sticky Summary & Action Bar */}
          <div className="border-border/70 bg-card/95 sticky top-16 z-20 flex flex-col justify-between gap-4 rounded-xl border p-4 shadow-sm backdrop-blur-md sm:flex-row sm:items-center sm:p-5">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div>
                <p className="text-muted-foreground text-xs">Workloads</p>
                <p className="font-mono text-lg font-semibold">
                  {formState.lines.length}
                </p>
              </div>
              <div className="bg-border hidden h-8 w-px sm:block" />
              <div>
                <p className="text-muted-foreground text-xs">
                  Monthly Requests
                </p>
                <p className="font-mono text-lg font-semibold">
                  {totals.totalRequests.toLocaleString()}
                </p>
              </div>
              <div className="bg-border hidden h-8 w-px sm:block" />
              <div>
                <p className="text-muted-foreground text-xs">
                  Est. Current Spend
                </p>
                <p className="text-primary font-mono text-lg font-semibold">
                  {totals.estimatedMonthlyUsd !== null
                    ? `$${totals.estimatedMonthlyUsd.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}/mo`
                    : "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddLine}
                className="gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Workload
              </Button>
            </div>
          </div>

          {/* Form-level Error Alert */}
          {formError && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          {/* Confirmation Success Banner */}
          {confirmedAt && !formError && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">
                  Workload profile confirmed &amp; validated ({confirmedAt})
                </p>
                <p className="text-xs opacity-90">
                  All {formState.lines.length} workload line(s) are confirmed
                  and validated.
                </p>
              </div>
            </div>
          )}

          {/* Empty State or Workload Lines */}
          {formState.lines.length === 0 ? (
            <Card className="border-border border-dashed">
              <CardHeader className="text-center">
                <CardTitle className="text-base">
                  No workload lines added
                </CardTitle>
                <CardDescription>
                  Add a workload line manually or switch to AI Description to
                  extract workloads from plain English.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center gap-3 pb-8">
                <Button
                  type="button"
                  onClick={handleAddLine}
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Workload Line
                </Button>
                <Button type="button" variant="outline" onClick={handleReset}>
                  Restore Default
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {formState.lines.map((line, index) => (
                <WorkloadLineCard
                  key={line.id}
                  index={index}
                  line={line}
                  errors={lineErrors[line.id]}
                  onChange={handleUpdateLine}
                  onRemove={handleRemoveLine}
                />
              ))}
            </div>
          )}

          {/* Bottom Submit Footer */}
          <div className="border-border/60 flex flex-col items-stretch justify-between gap-3 border-t pt-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-normal">
                Deterministic Engine
              </Badge>
              <span className="text-muted-foreground text-xs">
                Calculations run server-side after confirmation.
              </span>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Calculating Optimization...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Confirm &amp; Validate Workload
                </>
              )}
            </Button>
          </div>
        </form>
      )}

      {optimizationReport && confirmedLines.length > 0 && (
        <OptimizationResults
          report={optimizationReport}
          lines={confirmedLines}
        />
      )}
    </div>
  );
}
