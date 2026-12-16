import { PRICING_LAST_VERIFIED_DATE } from "@/lib/pricing/data";
import { getModelById } from "@/lib/pricing/index";
import type { WorkloadLine } from "@/lib/validations/workload";
import { calculateBatchSavings } from "@/lib/calculations/batchOptimizationService";
import { calculateCachingSavings } from "@/lib/calculations/cachingOptimizationService";
import {
  METERLINE_COMMITTED_DISCOUNT_PCT,
  calculateCommittedCapacityDiscount,
} from "@/lib/calculations/committedCapacityService";
import { calculateMonthlyCost } from "@/lib/calculations/costCalculationService";
import { evaluateModelDowngrades } from "@/lib/calculations/modelRecommendationService";
import {
  DEFAULT_ROUTING_SIMPLE_TRAFFIC_PCT,
  calculateRoutingSavings,
} from "@/lib/calculations/routingOptimizationService";
import {
  CalculationValidationError,
  roundUsd,
  type LineOptimizationResult,
  type ModelRecommendation,
  type OptimizationLeverId,
  type OptimizationLeverSummary,
  type OptimizationOptions,
  type OptimizationReport,
  type PricingSourceReference,
} from "@/lib/calculations/types";

const HONEST_SAVINGS_THRESHOLD_USD = 50;
const COMMITTED_CAPACITY_HIGHLIGHT_USD = 1000;

const LEVER_LABELS: Record<OptimizationLeverId, string> = {
  model_downgrade: "Model Downgrade",
  prompt_caching: "Prompt Caching",
  batch_processing: "24h Batch Processing",
  routing_optimization: "Routing Optimization",
  committed_capacity: "Meterline Committed Capacity (20%)",
};

function optimizeSingleLine(
  line: WorkloadLine,
  options: OptimizationOptions
): LineOptimizationResult {
  // Step 1: Current baseline cost
  const baseline = calculateMonthlyCost(line);

  // Step 2: Eligible model downgrade
  const downgrade = evaluateModelDowngrades(line, baseline);

  // Step 3: Prompt caching on selected model
  const caching = calculateCachingSavings(
    line,
    downgrade.selectedModel,
    downgrade.selectedCostBreakdown
  );

  // Step 4: Batch pricing on remaining eligible traffic
  const batch = calculateBatchSavings(
    line,
    downgrade.selectedModel,
    caching.step.costAfterUsd
  );

  // Step 5: Routing optimization on non-overlapping real-time traffic
  const routing = calculateRoutingSavings(
    line,
    downgrade.selectedModel,
    batch.step.costAfterUsd,
    batch.realtimeRemainingCostUsd,
    options.routingSimpleTrafficPct
  );

  // Step 6: Meterline 20% committed capacity discount on remaining eligible cost
  const committed = calculateCommittedCapacityDiscount(
    routing.step.costAfterUsd,
    options.committedCapacityDiscountPct
  );

  const steps = [
    downgrade.step,
    caching.step,
    batch.step,
    routing.step,
    committed,
  ];

  const optimizedRaw = committed.costAfterUsd;
  const savingsRaw = Math.max(0, baseline.totalMonthlyCostUsd - optimizedRaw);
  const savingsPercentage =
    baseline.totalMonthlyCostUsd > 0
      ? (savingsRaw / baseline.totalMonthlyCostUsd) * 100
      : 0;

  return {
    lineId: line.id,
    label: line.label?.trim() || `Workload (${baseline.modelName})`,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    baseline,
    selectedModel: downgrade.selectedModel,
    topRecommendations: downgrade.topRecommendations,
    routingBreakdown: routing.routingBreakdown,
    steps,
    optimizedMonthlyCostUsd: optimizedRaw,
    monthlySavingsUsd: savingsRaw,
    savingsPercentage,
  };
}

/**
 * Deterministic 6-step LLM Cost Optimization Engine.
 * Operates sequentially on remaining applicable cost to prevent double-counting.
 */
export function runOptimizationEngine(
  lines: readonly WorkloadLine[],
  options: OptimizationOptions = {}
): OptimizationReport {
  if (lines.length === 0) {
    throw new CalculationValidationError(
      "At least one workload line is required to run cost optimization."
    );
  }

  const perLineBreakdown = lines.map((line) =>
    optimizeSingleLine(line, options)
  );

  let currentRaw = 0;
  let optimizedRaw = 0;

  const leverTotals: Record<OptimizationLeverId, number> = {
    model_downgrade: 0,
    prompt_caching: 0,
    batch_processing: 0,
    routing_optimization: 0,
    committed_capacity: 0,
  };

  const recommendationMap = new Map<string, ModelRecommendation>();
  const sourceMap = new Map<string, PricingSourceReference>();

  const registerSource = (modelId: string) => {
    if (sourceMap.has(modelId)) return;
    const model = getModelById(modelId);
    if (model) {
      sourceMap.set(modelId, {
        provider: model.provider,
        modelId: model.id,
        modelName: model.name,
        officialPricingUrl: model.officialPricingUrl,
        lastVerifiedDate: model.lastVerifiedDate,
      });
    }
  };

  for (const lineResult of perLineBreakdown) {
    currentRaw += lineResult.baseline.totalMonthlyCostUsd;
    optimizedRaw += lineResult.optimizedMonthlyCostUsd;

    registerSource(lineResult.baseline.modelId);
    registerSource(lineResult.selectedModel.id);

    for (const step of lineResult.steps) {
      leverTotals[step.lever] += step.savingsUsd;
    }

    for (const rec of lineResult.topRecommendations) {
      registerSource(rec.modelId);
      const existing = recommendationMap.get(rec.modelId);
      if (!existing || rec.savingsVsCurrentUsd > existing.savingsVsCurrentUsd) {
        recommendationMap.set(rec.modelId, rec);
      }
    }

    if (lineResult.routingBreakdown) {
      registerSource(lineResult.routingBreakdown.simpleModelId);
    }
  }

  const totalSavingsRaw = Math.max(0, currentRaw - optimizedRaw);
  const currentMonthlyCostUsd = roundUsd(currentRaw);
  const optimizedMonthlyCostUsd = roundUsd(optimizedRaw);
  const monthlySavingsUsd = roundUsd(totalSavingsRaw);
  const annualSavingsUsd = roundUsd(totalSavingsRaw * 12);
  const savingsPercentage =
    currentRaw > 0 ? roundUsd((totalSavingsRaw / currentRaw) * 100) : 0;

  const savingsByLever: OptimizationLeverSummary[] = (
    Object.keys(leverTotals) as OptimizationLeverId[]
  ).map((lever) => {
    const raw = leverTotals[lever];
    return {
      lever,
      label: LEVER_LABELS[lever],
      totalSavingsUsd: roundUsd(raw),
      shareOfSavingsPct:
        totalSavingsRaw > 0 ? roundUsd((raw / totalSavingsRaw) * 100) : 0,
    };
  });

  const isAlreadyOptimized =
    currentMonthlyCostUsd === 0 ||
    monthlySavingsUsd < HONEST_SAVINGS_THRESHOLD_USD;

  const honestResultMessage = isAlreadyOptimized
    ? "Your workload is already reasonably optimized (potential savings are below $50/month). No unnecessary model changes are recommended—consider enabling price-drop alerts to capture future provider reductions."
    : `TokenWise identified $${monthlySavingsUsd.toLocaleString()}/month ($${annualSavingsUsd.toLocaleString()}/year) in non-overlapping savings across ${perLineBreakdown.length} workload line(s).`;

  const routingPct = Math.round(
    (options.routingSimpleTrafficPct ?? DEFAULT_ROUTING_SIMPLE_TRAFFIC_PCT) *
      100
  );
  const committedPct = Math.round(
    (options.committedCapacityDiscountPct ?? METERLINE_COMMITTED_DISCOUNT_PCT) *
      100
  );

  const assumptions = [
    "Sequential optimization prevents double-counting: Model Downgrade -> Prompt Caching -> 24h Batch -> Routing -> Committed Capacity.",
    `Routing optimization assumes ${routingPct}% of remaining non-batchable traffic is simple enough for a smaller model (configurable; skipped for "Must stay frontier").`,
    `Meterline Committed Capacity applies a flat ${committedPct}% discount to remaining eligible spend — this is an assignment assumption, not a verified provider rate.`,
    "Anthropic prompt caching models a 5-minute TTL write refresh cadence (up to 12 refreshes/hr, capped at monthly requests).",
    "DeepSeek pricing uses peak-hour rates as a conservative baseline; Google Gemini context caching excludes separate hourly cache storage fees.",
  ];

  const recommendedModels = Array.from(recommendationMap.values())
    .sort((a, b) => b.savingsVsCurrentUsd - a.savingsVsCurrentUsd)
    .slice(0, 3);

  return {
    currentMonthlyCostUsd,
    optimizedMonthlyCostUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPercentage,
    status: isAlreadyOptimized
      ? "already_optimized"
      : "optimized_savings_found",
    honestResultMessage,
    suggestPriceDropAlerts: isAlreadyOptimized,
    highlightCommittedCapacity:
      monthlySavingsUsd > COMMITTED_CAPACITY_HIGHLIGHT_USD,
    perLineBreakdown,
    savingsByLever,
    recommendedModels,
    assumptions,
    pricingSources: Array.from(sourceMap.values()),
    pricingVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  };
}
