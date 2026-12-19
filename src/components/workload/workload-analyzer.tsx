"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
  X,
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
import { AiIntakePanel } from "@/components/workload/ai-intake-panel";
import {
  WorkloadLineCard,
  type WorkloadLineErrors,
} from "@/components/workload/workload-line-card";
import { cn } from "@/lib/utils";

const OptimizationResults = dynamic(
  () =>
    import("@/components/results/optimization-results").then(
      (mod) => mod.OptimizationResults
    ),
  {
    ssr: false,
    loading: () => (
      <Card className="border-border/70">
        <CardContent className="flex items-center justify-center gap-3 py-12">
          <Loader2
            className="text-muted-foreground h-5 w-5 animate-spin"
            aria-hidden="true"
          />
          <span className="text-muted-foreground text-sm">
            Loading optimization dashboard...
          </span>
        </CardContent>
      </Card>
    ),
  }
);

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

  const formRef = useRef<HTMLFormElement>(null);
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const hasUnconfirmedAiLines = useMemo(
    () => formState.lines.some((l) => l.aiMeta && !l.aiMeta.confirmed),
    [formState.lines]
  );

  const totals = useMemo(() => {
    let totalRequests = 0;
    let estimatedMonthlyUsd = 0;
    let hasValidCost = formState.lines.length > 0;
    const uniqueModels = new Set<string>();

    for (const line of formState.lines) {
      if (line.model) uniqueModels.add(line.model);
      const reqs = Number.isFinite(line.monthlyRequests)
        ? Math.max(0, line.monthlyRequests)
        : 0;
      totalRequests += reqs;

      try {
        estimatedMonthlyUsd += calculateMonthlyCost(line).totalMonthlyCostUsd;
      } catch {
        hasValidCost = false;
      }
    }

    return {
      totalRequests,
      uniqueModelCount: uniqueModels.size,
      estimatedMonthlyUsd: hasValidCost ? estimatedMonthlyUsd : null,
    };
  }, [formState.lines]);

  // Progress Indicator Step: 1 = Add Workloads, 2 = Configure Usage, 3 = Analyze Costs
  const activeStep = optimizationReport
    ? 3
    : formState.lines.length > 0 && totals.estimatedMonthlyUsd !== null
      ? 2
      : 1;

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
    showToast(
      `Extracted ${mappedLines.length} workload(s). Review and confirm below.`
    );
  };

  const handleAddLine = () => {
    setConfirmedAt(null);
    setFormError(null);
    setOptimizationReport(null);
    setFormState((prev) => ({
      lines: [...prev.lines, createDefaultWorkloadLine(prev.lines.length + 1)],
    }));
    showToast("Added new workload line.");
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
    showToast("Workload line removed.");
  };

  const handleReset = () => {
    setLineErrors({});
    setFormError(null);
    setConfirmedAt(null);
    setAiSummary(null);
    setOptimizationReport(null);
    resetStoredForm();
    showToast("Reset to default workload.");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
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

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
      try {
        const res = await fetch("/api/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: result.data.lines }),
          signal: controller.signal,
        });
        if (res && res.ok) {
          const payload = (await res.json()) as ApiResponse<OptimizationReport>;
          if (payload.data) {
            setOptimizationReport(payload.data);
            showToast("Optimization report calculated.");
          }
        } else if (res && !res.ok) {
          const payload = (await res.json()) as ApiResponse<OptimizationReport>;
          setFormError(
            payload.error?.message ??
              "Could not calculate optimization report. Please try again."
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setFormError(
            "Optimization request timed out. Please try again shortly."
          );
        }
        // Otherwise confirmation still succeeds; results panel is omitted if /api/optimize is unreachable
      } finally {
        window.clearTimeout(timeoutId);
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
      {/* 3-Step Progress Indicator */}
      <nav aria-label="Analysis progress" className="grid gap-3 sm:grid-cols-3">
        {[
          { num: 1, title: "Add Workloads" },
          { num: 2, title: "Configure Usage" },
          { num: 3, title: "Analyze Costs" },
        ].map((step) => {
          const completed = activeStep > step.num;
          const current = activeStep === step.num;
          return (
            <div
              key={step.num}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-2.5 text-xs transition-colors",
                current
                  ? "border-primary/40 bg-primary/10 text-foreground"
                  : completed
                    ? "border-border/70 bg-card text-foreground"
                    : "border-border/50 bg-muted/20 text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold",
                  current || completed
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {step.num}
              </span>
              <span className="font-medium">{step.title}</span>
            </div>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="border-primary/30 bg-card flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs shadow-sm"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2
              className="text-primary h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            {toastMessage}
          </span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-muted-foreground hover:text-foreground rounded p-0.5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Input Method Selector */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() =>
            setInputMode(inputMode === "manual" ? "both" : "manual")
          }
          aria-pressed={inputMode === "manual"}
          className={cn(
            "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
            inputMode === "manual"
              ? "border-primary bg-primary/10"
              : "border-border/70 bg-card hover:border-border"
          )}
        >
          <div className="bg-primary/10 text-primary border-primary/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold">Manual Entry</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Configure provider cards, token volumes, and caching/batching
              sliders directly.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setInputMode(inputMode === "ai" ? "both" : "ai")}
          aria-pressed={inputMode === "ai"}
          className={cn(
            "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
            inputMode === "ai"
              ? "border-primary bg-primary/10"
              : "border-border/70 bg-card hover:border-border"
          )}
        >
          <div className="bg-primary/10 text-primary border-primary/20 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border">
            <Wand2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold">Describe with AI</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Extract structured workload lines from plain English using Gemini.
            </p>
          </div>
        </button>
      </div>

      {inputMode !== "manual" && (
        <AiIntakePanel onExtracted={handleAiExtracted} />
      )}

      {inputMode !== "ai" && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6"
        >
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

          {/* Sticky Summary Panel */}
          <div className="border-border/70 bg-card/95 sticky top-16 z-20 flex flex-col justify-between gap-4 rounded-xl border p-4 shadow-sm backdrop-blur-md lg:flex-row lg:items-center lg:p-5">
            <div className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-6">
              <div>
                <p className="text-muted-foreground text-xs">Total Workloads</p>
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
                <p className="text-muted-foreground text-xs">Selected Models</p>
                <p className="font-mono text-lg font-semibold">
                  {totals.uniqueModelCount}
                </p>
              </div>
              <div className="bg-border hidden h-8 w-px sm:block" />
              <div>
                <p className="text-muted-foreground text-xs">
                  Est. Current Cost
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
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={() => formRef.current?.requestSubmit()}
                className="gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Calculate Optimization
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
              className="border-primary/30 bg-primary/10 text-foreground flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm"
            >
              <CheckCircle2
                className="text-primary mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">
                  Workload profile confirmed &amp; validated ({confirmedAt})
                </p>
                <p className="text-muted-foreground text-xs">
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
                  Add a workload line manually or switch to Describe with AI to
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
                Auto-saved locally
              </Badge>
              <span className="text-muted-foreground text-xs">
                Calculations run deterministically on the server after
                confirmation.
              </span>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="gap-2 rounded-lg"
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
          onEditWorkloads={() =>
            formRef.current?.scrollIntoView({ behavior: "smooth" })
          }
        />
      )}
    </div>
  );
}
