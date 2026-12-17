"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Cpu, Trash2 } from "lucide-react";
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

  const estimatedCurrentCost = useMemo(() => {
    try {
      const breakdown = calculateMonthlyCost(line);
      return breakdown.totalMonthlyCostUsd;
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
  const selectedModelMeta = availableModels.find((m) => m.id === line.model);
  const taskLabel =
    TASK_TYPE_OPTIONS.find((t) => t.value === line.taskType)?.label ??
    line.taskType;

  return (
    <Card
      className={cn(
        "border-border/70 hover:border-border shadow-xs transition-all",
        hasErrors && "border-destructive/50"
      )}
    >
      <CardHeader className="border-border/50 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="bg-primary/10 text-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-md">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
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
          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <span className="hidden font-mono lg:inline">
              {selectedModelMeta?.name ?? line.model} · {taskLabel}
            </span>
            {estimatedCurrentCost !== null && (
              <Badge variant="secondary" className="font-mono text-xs">
                Est. $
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
                : `Expand workload ${index + 1}`
            }
            className="h-8 px-2"
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                expanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove workload ${index + 1}`}
            className="text-muted-foreground hover:text-destructive h-8 gap-1.5 px-2.5"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Remove</span>
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-6 pt-5">
          {/* Group 1: Model & Traffic */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Provider */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Label htmlFor={`provider-${line.id}`}>Provider</Label>
                {renderFieldFlags("provider")}
              </div>
              <Select
                value={line.provider}
                onValueChange={(val) => {
                  if (val) handleProviderChange(val as ProviderId);
                }}
              >
                <SelectTrigger
                  id={`provider-${line.id}`}
                  aria-invalid={Boolean(errors?.provider)}
                >
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  {PROVIDERS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {renderUncertainHint("provider")}
              {errors?.provider && (
                <p role="alert" className="text-destructive text-xs">
                  {errors.provider}
                </p>
              )}
            </div>

            {/* Model */}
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
                      {m.name}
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

          {/* Group 2: Quality & Optimization Levers */}
          <div className="border-border/50 bg-muted/20 grid gap-5 rounded-xl border p-4 sm:grid-cols-3">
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
              {renderUncertainHint("qualityRequirement")}
              {errors?.qualityRequirement && (
                <p role="alert" className="text-destructive text-xs">
                  {errors.qualityRequirement}
                </p>
              )}
            </div>

            {/* Repeated Input Prefix % */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Label htmlFor={`prefix-pct-${line.id}`}>
                  Repeated input prefix (%)
                </Label>
                <FieldTooltip
                  label="About repeated input prefix percentage"
                  description="Share of input tokens (0–100%) that stays identical across requests—such as system prompts, tool schemas, or shared documents—making it eligible for prompt caching discounts."
                />
                {renderFieldFlags("repeatedPrefixPct")}
              </div>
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
                className="font-mono"
              />
              {renderUncertainHint("repeatedPrefixPct")}
              {errors?.repeatedPrefixPct && (
                <p role="alert" className="text-destructive text-xs">
                  {errors.repeatedPrefixPct}
                </p>
              )}
            </div>

            {/* 24h Batchable % */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Label htmlFor={`batch-pct-${line.id}`}>
                  Can wait up to 24h (%)
                </Label>
                <FieldTooltip
                  label="About 24-hour batchable percentage"
                  description="Share of requests (0–100%) that do not require real-time responses and can run via asynchronous 24-hour batch APIs for lower per-token rates."
                />
                {renderFieldFlags("batchablePct")}
              </div>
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
                className="font-mono"
              />
              {renderUncertainHint("batchablePct")}
              {errors?.batchablePct && (
                <p role="alert" className="text-destructive text-xs">
                  {errors.batchablePct}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
