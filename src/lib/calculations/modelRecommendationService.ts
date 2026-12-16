import { MODEL_PRICING_CATALOG } from "@/lib/pricing/data";
import { getModelById } from "@/lib/pricing/index";
import type { ModelPricingEntry, ModelTier } from "@/lib/pricing/schemas";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/validations/workload";
import { calculateMonthlyCost } from "@/lib/calculations/costCalculationService";
import {
  MissingPricingError,
  type LeverStepResult,
  type ModelRecommendation,
  type MonthlyCostBreakdown,
} from "@/lib/calculations/types";

function getAllowedTiers(
  qualityRequirement: QualityRequirement,
  taskType: TaskType
): ModelTier[] {
  if (qualityRequirement === "frontier") {
    return ["flagship"];
  }
  if (qualityRequirement === "good_enough") {
    return ["flagship", "mid-tier"];
  }
  // "cheapest": allow economy unless agentic_multistep (avoid compounding tool-call errors)
  if (taskType === "agentic_multistep") {
    return ["flagship", "mid-tier"];
  }
  return ["flagship", "mid-tier", "economy"];
}

function buildTradeOffNote(
  current: ModelPricingEntry,
  candidate: ModelPricingEntry
): string {
  if (candidate.quality.tier === current.quality.tier) {
    return candidate.provider === current.provider
      ? "Same quality tier; lower unit token rates."
      : `Cross-provider ${candidate.quality.tier} alternative; verify prompt compatibility.`;
  }
  if (candidate.quality.tier === "mid-tier") {
    return "Mid-tier model: slightly less nuanced on edge-case reasoning than frontier.";
  }
  return "Economy model: best for bounded/structured tasks; weaker on open-ended reasoning.";
}

function buildRecommendationReason(
  line: WorkloadLine,
  candidate: ModelPricingEntry,
  savingsUsd: number,
  baselineCostUsd: number
): string {
  const pct =
    baselineCostUsd > 0 ? Math.round((savingsUsd / baselineCostUsd) * 100) : 0;
  const taskMatch = candidate.quality.bestForTasks.includes(line.taskType)
    ? `well-suited for ${line.taskType.replace("_", " ")}`
    : `meets "${line.qualityRequirement}" quality floor`;

  return `${candidate.name} (${candidate.quality.tier}) ${taskMatch} and reduces baseline cost by ${pct}%.`;
}

export interface ModelDowngradeResult {
  step: LeverStepResult;
  selectedModel: ModelPricingEntry;
  selectedCostBreakdown: MonthlyCostBreakdown;
  topRecommendations: ModelRecommendation[];
}

/**
 * Step 2: Evaluates eligible cheaper models matching the workload's quality
 * requirement, task type, and context window, returning the top 3 options.
 */
export function evaluateModelDowngrades(
  line: WorkloadLine,
  baseline: MonthlyCostBreakdown
): ModelDowngradeResult {
  const currentModel = getModelById(line.model);
  if (!currentModel) {
    throw new MissingPricingError(line.model);
  }

  const allowedTiers = getAllowedTiers(line.qualityRequirement, line.taskType);
  const requiredTokens = line.avgInputTokens + line.avgOutputTokens;

  const eligibleCandidates: ModelRecommendation[] = [];

  for (const candidate of MODEL_PRICING_CATALOG) {
    if (candidate.id === currentModel.id) continue;
    if (!allowedTiers.includes(candidate.quality.tier)) continue;
    if (candidate.contextWindow < requiredTokens) continue;

    const candidateCost = calculateMonthlyCost(line, candidate);
    const savingsVsCurrentUsd =
      baseline.totalMonthlyCostUsd - candidateCost.totalMonthlyCostUsd;

    if (savingsVsCurrentUsd > 0) {
      eligibleCandidates.push({
        modelId: candidate.id,
        modelName: candidate.name,
        provider: candidate.provider,
        inputCostUsd: candidateCost.inputCostUsd,
        outputCostUsd: candidateCost.outputCostUsd,
        estimatedMonthlyCostUsd: candidateCost.totalMonthlyCostUsd,
        savingsVsCurrentUsd,
        qualityTier: candidate.quality.tier,
        tradeOff: buildTradeOffNote(currentModel, candidate),
        reason: buildRecommendationReason(
          line,
          candidate,
          savingsVsCurrentUsd,
          baseline.totalMonthlyCostUsd
        ),
      });
    }
  }

  eligibleCandidates.sort(
    (a, b) => a.estimatedMonthlyCostUsd - b.estimatedMonthlyCostUsd
  );

  const topRecommendations = eligibleCandidates.slice(0, 3);
  const bestOption = topRecommendations[0];

  if (!bestOption) {
    return {
      step: {
        lever: "model_downgrade",
        label: "Model Downgrade",
        applied: false,
        costBeforeUsd: baseline.totalMonthlyCostUsd,
        savingsUsd: 0,
        costAfterUsd: baseline.totalMonthlyCostUsd,
        explanation:
          line.qualityRequirement === "frontier"
            ? `No cheaper flagship model found for "${line.model}" under "Must stay frontier".`
            : `Current model "${currentModel.name}" is already the lowest-cost eligible option.`,
      },
      selectedModel: currentModel,
      selectedCostBreakdown: baseline,
      topRecommendations: [],
    };
  }

  const selectedModel = getModelById(bestOption.modelId) ?? currentModel;
  const selectedCostBreakdown = calculateMonthlyCost(line, selectedModel);

  return {
    step: {
      lever: "model_downgrade",
      label: "Model Downgrade",
      applied: true,
      costBeforeUsd: baseline.totalMonthlyCostUsd,
      savingsUsd: bestOption.savingsVsCurrentUsd,
      costAfterUsd: selectedCostBreakdown.totalMonthlyCostUsd,
      explanation: `Switching from ${currentModel.name} to ${selectedModel.name} (${selectedModel.quality.tier}) lowers base spend.`,
    },
    selectedModel,
    selectedCostBreakdown,
    topRecommendations,
  };
}
