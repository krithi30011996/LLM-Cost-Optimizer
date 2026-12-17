"use client";

import { useMemo, useState } from "react";
import { Check, Cpu, Pencil, Trash2 } from "lucide-react";
import { calculateMonthlyCost } from "@/lib/calculations/costCalculationService";
import {
  PROVIDERS,
  getDefaultModelForProvider,
  getModelsForProvider,
  type ProviderId,
} from "@/lib/pricing/models";
import {
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/validations/workload";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldTooltip } from "@/components/workload/field-tooltip";
import { cn } from "@/lib/utils";

export type WorkloadLineErrors = Partial<Record<keyof WorkloadLine, string>>;

interface WorkloadLineCardProps {
  index: number;
  line: WorkloadLine;
  errors?: WorkloadLineErrors;
  onChange: (id: string, updated: WorkloadLine) => void;
  onRemove: (id: string) => void;
}

export function WorkloadLineCard({
  index,
  line,
  errors,
  onChange,
  onRemove,
}: WorkloadLineCardProps) {
  const [expanded, setExpanded] = useState(true);
  const availableModels = getModelsForProvider(line.provider);
  const selectedModelMeta = availableModels.find((m) => m.id === line.model);
  const selectedProviderMeta = PROVIDERS.find((p) => p.id === line.provider);

  const estimatedCurrentCost = useMemo(() => {
    try {
      return calculateMonthlyCost(line).totalMonthlyCostUsd;
    } catch {
      return null;
    }
  }, [line]);

  const isInferred = (field: string) =>
    line.aiMeta?.inferredFields.includes(field) ?? false;

  const getUncertainReason = (field: string) =>
    line.aiMeta?.uncertainFields.find((u) => u.field === field)?.reason;

  const updateWithMeta = (
    patch: Partial<WorkloadLine>,
    editedField?: string
  ) => {
    const nextAiMeta = line.aiMeta
      ? {
          ...line.aiMeta,
          confirmed: false,
          uncertainFields: editedField
            ? line.aiMeta.uncertainFields.filter((u) => u.field !== editedField)
            : line.aiMeta.uncertainFields,
        }
      : undefined;

    onChange(line.id, {
      ...line,
      ...patch,
      ...(nextAiMeta ? { aiMeta: nextAiMeta } : {}),
    });
  };

  const handleProviderChange = (nextProvider: ProviderId) => {
    updateWithMeta(
      {
        provider: nextProvider,
        model: getDefaultModelForProvider(nextProvider),
      },
      "provider"
    );
  };

  const handleNumberChange = (
    field:
      | "monthlyRequests"
      | "avgInputTokens"
      | "avgOutputTokens"
      | "repeatedPrefixPct"
      | "batchablePct",
    raw: string
  ) => {
    const parsed = raw === "" ? Number.NaN : Number(raw);
    updateWithMeta({ [field]: parsed }, field);
  };

  const displayValue = (n: number | null | undefined) =>
    typeof n === "number" && Number.isFinite(n) ? String(n) : "";

  const sliderValue = (n: number | null | undefined) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.min(100, Math.max(0, n))
      : 0;

  const renderFieldFlags = (field: string) => {
    const uncertain = getUncertainReason(field);
    const inferred = isInferred(field);

    return (
      <>
        {inferred && (
          <Badge
            variant="secondary"
            className="h-4 px-1.5 text-[10px] font-normal"
          >
            Inferred
          </Badge>
        )}
        {uncertain && (
          <Badge
            variant="outline"
            className="h-4 border-amber-500/50 bg-amber-500/10 px-1.5 text-[10px] font-normal text-amber-700 dark:text-amber-300"
          >
            Needs confirmation
          </Badge>
        )}
      </>
    );
  };

  const renderUncertainHint = (field: string) => {
    const reason = getUncertainReason(field);
    if (!reason || errors?.[field as keyof WorkloadLine]) return null;
    return (
      <p className="text-xs text-amber-700 dark:text-amber-300">{reason}</p>
    );
  };

  const hasErrors = Boolean(errors && Object.keys(errors).length > 0);
  const taskLabel =
    TASK_TYPE_OPTIONS.find((t) => t.value === line.taskType)?.label ??
    line.taskType;

  return (
    <Card
      className={cn(
        "border-border/70 hover:border-border rounded-xl shadow-xs transition-colors",
        hasErrors && "border-destructive/50"
      )}
    >
      {/* Card Header / Collapsed Summary */}
      <CardHeader className="border-border/50 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="bg-primary/10 text-primary border-primary/20 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <Badge variant="outline" className="font-mono text-xs">
            #{index + 1}
          </Badge>
          <div className="max-w-xs min-w-[170px] flex-1">
            <Label htmlFor={`label-${line.id}`} className="sr-only">
              Workload name
            </Label>
            <Input
              id={`label-${line.id}`}
              value={line.label ?? ""}
              onChange={(e) => updateWithMeta({ label: e.target.value })}
              placeholder={`Workload #${index + 1} (e.g. Support Chat)`}
              className="h-8 text-sm font-medium"
            />
          </div>
          {line.aiMeta && (
            <Badge
              variant={line.aiMeta.confirmed ? "secondary" : "outline"}
              className={
                line.aiMeta.confirmed
                  ? "text-xs font-normal"
                  : "border-amber-500/50 bg-amber-500/10 text-xs font-normal text-amber-700 dark:text-amber-300"
              }
            >
              {line.aiMeta.confirmed
                ? "AI Extracted · Confirmed"
                : "AI Extracted · Review Required"}
            </Badge>
          )}
          <CardTitle className="sr-only">Workload {index + 1}</CardTitle>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono">
              {selectedProviderMeta?.name ?? line.provider} ·{" "}
              {selectedModelMeta?.name ?? line.model}
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{taskLabel}</span>
            {Number.isFinite(line.monthlyRequests) && (
              <span className="hidden font-mono lg:inline">
                · {line.monthlyRequests.toLocaleString()} req/mo
              </span>
            )}
            {estimatedCurrentCost !== null && (
              <Badge variant="secondary" className="font-mono text-xs">
                $
                {estimatedCurrentCost.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                /mo
              </Badge>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={
              expanded
                ? `Collapse workload ${index + 1}`
                : `Edit workload ${index + 1}`
            }
            className="h-8 gap-1 px-2 text-xs"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{expanded ? "Collapse" : "Edit"}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove workload ${index + 1}`}
            className="text-muted-foreground hover:text-destructive h-8 gap-1 px-2 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Remove</span>
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-6 pt-5">
          {/* Section 1: Model Information */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                Model Information
              </h3>
              {selectedModelMeta && (
                <span className="text-muted-foreground font-mono text-[11px]">
                  ${selectedModelMeta.inputPricePer1M}/1M in · $
                  {selectedModelMeta.outputPricePer1M}/1M out ·{" "}
                  {(selectedModelMeta.contextWindow / 1000).toLocaleString()}K
                  ctx
                </span>
              )}
            </div>

            {/* Visual Provider Cards */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Label>Provider</Label>
                {renderFieldFlags("provider")}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {PROVIDERS.map((p) => {
                  const active = p.id === line.provider;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleProviderChange(p.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-start rounded-lg border p-2.5 text-left transition-all",
                        active
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border/70 bg-background/50 text-muted-foreground hover:border-border hover:text-foreground"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold">
                          {p.name.replace(" (Hosted Open-Weight)", "")}
                        </span>
                        {active && (
                          <Check
                            className="text-primary h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <span className="mt-0.5 font-mono text-[10px] opacity-75">
                        {getModelsForProvider(p.id).length} models
                      </span>
                    </button>
                  );
                })}
              </div>
              {renderUncertainHint("provider")}
              {errors?.provider && (
                <p role="alert" className="text-destructive text-xs">
                  {errors.provider}
                </p>
              )}
            </div>

            {/* Model Dropdown + Info */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`model-${line.id}`}>Model</Label>
                  {renderFieldFlags("model")}
                </div>
                <Select
                  value={line.model}
                  onValueChange={(val) => {
                    if (val) updateWithMeta({ model: val }, "model");
                  }}
                >
                  <SelectTrigger
                    id={`model-${line.id}`}
                    aria-invalid={Boolean(errors?.model)}
                  >
                    <SelectValue placeholder="Select model" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModels.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} ({m.quality.tier})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {renderUncertainHint("model")}
                {errors?.model && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.model}
                  </p>
                )}
              </div>

              <div className="border-border/60 bg-muted/25 flex flex-col justify-center rounded-lg border px-3.5 py-2.5 text-xs">
                <p className="font-medium">
                  {selectedModelMeta?.name ?? line.model}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {selectedModelMeta?.quality.benchmarkNotes ??
                    "Select a model to view verified tier and pricing metadata."}
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Usage Information */}
          <div className="border-border/50 space-y-4 border-t pt-5">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Usage Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Monthly Request Volume */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`requests-${line.id}`}>
                    Monthly request volume
                  </Label>
                  {renderFieldFlags("monthlyRequests")}
                </div>
                <Input
                  id={`requests-${line.id}`}
                  type="number"
                  min={1}
                  step={1000}
                  value={displayValue(line.monthlyRequests)}
                  onChange={(e) =>
                    handleNumberChange("monthlyRequests", e.target.value)
                  }
                  aria-invalid={Boolean(errors?.monthlyRequests)}
                  className="font-mono"
                />
                {renderUncertainHint("monthlyRequests")}
                {errors?.monthlyRequests && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.monthlyRequests}
                  </p>
                )}
              </div>

              {/* Average Input Tokens */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`input-tokens-${line.id}`}>
                    Avg input tokens / request
                  </Label>
                  <FieldTooltip
                    label="About average input tokens"
                    description="Total prompt tokens sent per request, including system instructions, few-shot examples, retrieved RAG chunks, and user message. Roughly 750 words ≈ 1,000 tokens."
                  />
                  {renderFieldFlags("avgInputTokens")}
                </div>
                <Input
                  id={`input-tokens-${line.id}`}
                  type="number"
                  min={1}
                  step={50}
                  value={displayValue(line.avgInputTokens)}
                  onChange={(e) =>
                    handleNumberChange("avgInputTokens", e.target.value)
                  }
                  aria-invalid={Boolean(errors?.avgInputTokens)}
                  className="font-mono"
                />
                {renderUncertainHint("avgInputTokens")}
                {errors?.avgInputTokens && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.avgInputTokens}
                  </p>
                )}
              </div>

              {/* Average Output Tokens */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`output-tokens-${line.id}`}>
                    Avg output tokens / request
                  </Label>
                  <FieldTooltip
                    label="About average output tokens"
                    description="Average completion tokens generated by the model per request. Output tokens typically cost 3x–5x more than input tokens."
                  />
                  {renderFieldFlags("avgOutputTokens")}
                </div>
                <Input
                  id={`output-tokens-${line.id}`}
                  type="number"
                  min={1}
                  step={50}
                  value={displayValue(line.avgOutputTokens)}
                  onChange={(e) =>
                    handleNumberChange("avgOutputTokens", e.target.value)
                  }
                  aria-invalid={Boolean(errors?.avgOutputTokens)}
                  className="font-mono"
                />
                {renderUncertainHint("avgOutputTokens")}
                {errors?.avgOutputTokens && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.avgOutputTokens}
                  </p>
                )}
              </div>

              {/* Task Type */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`task-type-${line.id}`}>Task type</Label>
                  {renderFieldFlags("taskType")}
                </div>
                <Select
                  value={line.taskType}
                  onValueChange={(val) => {
                    if (val)
                      updateWithMeta({ taskType: val as TaskType }, "taskType");
                  }}
                >
                  <SelectTrigger
                    id={`task-type-${line.id}`}
                    aria-invalid={Boolean(errors?.taskType)}
                  >
                    <SelectValue placeholder="Select task type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_TYPE_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {renderUncertainHint("taskType")}
                {errors?.taskType && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.taskType}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Optimization Preferences */}
          <div className="border-border/50 bg-muted/20 space-y-4 rounded-xl border p-4">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Optimization Preferences
            </h3>

            <div className="grid gap-5 sm:grid-cols-3">
              {/* Quality Requirement */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Label htmlFor={`quality-${line.id}`}>
                    Quality requirement
                  </Label>
                  {renderFieldFlags("qualityRequirement")}
                </div>
                <Select
                  value={line.qualityRequirement}
                  onValueChange={(val) => {
                    if (val) {
                      updateWithMeta(
                        { qualityRequirement: val as QualityRequirement },
                        "qualityRequirement"
                      );
                    }
                  }}
                >
                  <SelectTrigger
                    id={`quality-${line.id}`}
                    aria-invalid={Boolean(errors?.qualityRequirement)}
                  >
                    <SelectValue placeholder="Select quality tier" />
                  </SelectTrigger>
                  <SelectContent>
                    {QUALITY_REQUIREMENT_OPTIONS.map((q) => (
                      <SelectItem key={q.value} value={q.value}>
                        {q.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-[11px]">
                  {
                    QUALITY_REQUIREMENT_OPTIONS.find(
                      (q) => q.value === line.qualityRequirement
                    )?.hint
                  }
                </p>
                {renderUncertainHint("qualityRequirement")}
                {errors?.qualityRequirement && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.qualityRequirement}
                  </p>
                )}
              </div>

              {/* Repeated Input Prefix % (Slider + Numeric Input) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`prefix-pct-${line.id}`}>
                      Repeated input prefix (%)
                    </Label>
                    <FieldTooltip
                      label="About repeated input prefix percentage"
                      description="Share of input tokens (0–100%) that stays identical across requests—such as system prompts, tool schemas, or shared documents—making it eligible for prompt caching discounts."
                    />
                  </div>
                  {renderFieldFlags("repeatedPrefixPct")}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label="Repeated input prefix slider"
                    value={sliderValue(line.repeatedPrefixPct)}
                    onChange={(e) =>
                      handleNumberChange("repeatedPrefixPct", e.target.value)
                    }
                    className="accent-primary h-1.5 w-full cursor-pointer"
                  />
                  <Input
                    id={`prefix-pct-${line.id}`}
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={displayValue(line.repeatedPrefixPct)}
                    onChange={(e) =>
                      handleNumberChange("repeatedPrefixPct", e.target.value)
                    }
                    aria-invalid={Boolean(errors?.repeatedPrefixPct)}
                    className="h-8 w-20 shrink-0 font-mono text-xs"
                  />
                </div>
                {renderUncertainHint("repeatedPrefixPct")}
                {errors?.repeatedPrefixPct && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.repeatedPrefixPct}
                  </p>
                )}
              </div>

              {/* 24h Batchable % (Slider + Numeric Input) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`batch-pct-${line.id}`}>
                      Can wait up to 24h (%)
                    </Label>
                    <FieldTooltip
                      label="About 24-hour batchable percentage"
                      description="Share of requests (0–100%) that do not require real-time responses and can run via asynchronous 24-hour batch APIs for lower per-token rates."
                    />
                  </div>
                  {renderFieldFlags("batchablePct")}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label="24-hour batchable traffic slider"
                    value={sliderValue(line.batchablePct)}
                    onChange={(e) =>
                      handleNumberChange("batchablePct", e.target.value)
                    }
                    className="accent-primary h-1.5 w-full cursor-pointer"
                  />
                  <Input
                    id={`batch-pct-${line.id}`}
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={displayValue(line.batchablePct)}
                    onChange={(e) =>
                      handleNumberChange("batchablePct", e.target.value)
                    }
                    aria-invalid={Boolean(errors?.batchablePct)}
                    className="h-8 w-20 shrink-0 font-mono text-xs"
                  />
                </div>
                {renderUncertainHint("batchablePct")}
                {errors?.batchablePct && (
                  <p role="alert" className="text-destructive text-xs">
                    {errors.batchablePct}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
