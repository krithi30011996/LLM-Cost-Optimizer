import { MODEL_PRICING_CATALOG } from "@/lib/pricing/data";
import type { ModelPricingEntry } from "@/lib/pricing/schemas";
import type { WorkloadLine } from "@/lib/validations/workload";
import { calculateMonthlyCost } from "@/lib/calculations/costCalculationService";
import type {
  LeverStepResult,
  RoutingGroupBreakdown,
} from "@/lib/calculations/types";

export const DEFAULT_ROUTING_SIMPLE_TRAFFIC_PCT = 0.4;

export interface RoutingOptimizationResult {
  step: LeverStepResult;
  routingBreakdown: RoutingGroupBreakdown | null;
}

function findCheapestRoutingTarget(
  line: WorkloadLine,
  selectedModel: ModelPricingEntry
): ModelPricingEntry | null {
  const requiredTokens = line.avgInputTokens + line.avgOutputTokens;
  const allowedTiers =
    line.taskType === "agentic_multistep"
      ? ["mid-tier"]
      : ["mid-tier", "economy"];

  let bestModel: ModelPricingEntry | null = null;
  let lowestCost = Number.POSITIVE_INFINITY;

  for (const candidate of MODEL_PRICING_CATALOG) {
    if (candidate.id === selectedModel.id) continue;
    if (!allowedTiers.includes(candidate.quality.tier)) continue;
    if (candidate.contextWindow < requiredTokens) continue;

    const cost = calculateMonthlyCost(line, candidate).totalMonthlyCostUsd;
    if (cost < lowestCost) {
      lowestCost = cost;
      bestModel = candidate;
    }
  }

  return bestModel;
}

/**
 * Step 5: Routes simple requests within the remaining non-batchable traffic
 * to a smaller model while retaining the selected model for complex requests.
 * Operating only on `realtimeRemainingCostUsd` prevents overlapping with batch savings.
 */
export function calculateRoutingSavings(
  line: WorkloadLine,
  selectedModel: ModelPricingEntry,
  costAfterBatchUsd: number,
  realtimeRemainingCostUsd: number,
  simpleTrafficPct = DEFAULT_ROUTING_SIMPLE_TRAFFIC_PCT
): RoutingOptimizationResult {
  const clampedSimplePct = Math.min(1, Math.max(0, simpleTrafficPct));

  if (
    line.monthlyRequests === 0 ||
    realtimeRemainingCostUsd <= 0 ||
    clampedSimplePct <= 0
  ) {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation:
          "No remaining real-time traffic available for request-level routing.",
      },
      routingBreakdown: null,
    };
  }

  if (line.qualityRequirement === "frontier") {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation:
          'Skipped routing to smaller models because quality requirement is "Must stay frontier".',
      },
      routingBreakdown: null,
    };
  }

  if (selectedModel.quality.tier === "economy") {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation: `${selectedModel.name} is already an economy-tier model; further routing yields no gain.`,
      },
      routingBreakdown: null,
    };
  }

  const simpleModel = findCheapestRoutingTarget(line, selectedModel);
  if (!simpleModel) {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation: "No cheaper eligible routing target model found.",
      },
      routingBreakdown: null,
    };
  }

  const selectedFullCost = calculateMonthlyCost(
    line,
    selectedModel
  ).totalMonthlyCostUsd;
  const simpleFullCost = calculateMonthlyCost(
    line,
    simpleModel
  ).totalMonthlyCostUsd;

  if (selectedFullCost <= 0 || simpleFullCost >= selectedFullCost) {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation: `${selectedModel.name} is already cheaper than or equal to routing targets.`,
      },
      routingBreakdown: null,
    };
  }

  // Compute exact cost of both groups on the remaining real-time slice
  const priceRatio = simpleFullCost / selectedFullCost;
  const complexGroupCostUsd = realtimeRemainingCostUsd * (1 - clampedSimplePct);
  const simpleGroupCostUsd =
    realtimeRemainingCostUsd * clampedSimplePct * priceRatio;

  const routedRealtimeCost = complexGroupCostUsd + simpleGroupCostUsd;
  const savingsUsd = Math.max(0, realtimeRemainingCostUsd - routedRealtimeCost);

  if (savingsUsd <= 0) {
    return {
      step: {
        lever: "routing_optimization",
        label: "Routing Optimization",
        applied: false,
        costBeforeUsd: costAfterBatchUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterBatchUsd,
        explanation: "Routing does not reduce remaining cost.",
      },
      routingBreakdown: null,
    };
  }

  const costAfterUsd = Math.max(0, costAfterBatchUsd - savingsUsd);
  const simplePctDisplay = Math.round(clampedSimplePct * 100);
  const complexPctDisplay = 100 - simplePctDisplay;

  return {
    step: {
      lever: "routing_optimization",
      label: "Routing Optimization",
      applied: true,
      costBeforeUsd: costAfterBatchUsd,
      savingsUsd,
      costAfterUsd,
      explanation: `Routed ${simplePctDisplay}% simple real-time requests to ${simpleModel.name} while keeping ${complexPctDisplay}% complex requests on ${selectedModel.name}.`,
    },
    routingBreakdown: {
      simpleTrafficPct: simplePctDisplay,
      complexTrafficPct: complexPctDisplay,
      simpleModelId: simpleModel.id,
      simpleModelName: simpleModel.name,
      complexModelId: selectedModel.id,
      complexModelName: selectedModel.name,
      simpleGroupCostUsd,
      complexGroupCostUsd,
    },
  };
}
