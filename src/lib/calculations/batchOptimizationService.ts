import { getAvailableBatchPricing } from "@/lib/pricing/index";
import type { ModelPricingEntry } from "@/lib/pricing/schemas";
import type { WorkloadLine } from "@/lib/validations/workload";
import type { LeverStepResult } from "@/lib/calculations/types";

export interface BatchOptimizationResult {
  step: LeverStepResult;
  realtimeRemainingCostUsd: number;
  batchRemainingCostUsd: number;
}

/**
 * Step 4: Applies provider-specific 24-hour batch discounts strictly to the
 * batch-eligible traffic share on top of the post-caching remaining cost.
 */
export function calculateBatchSavings(
  line: WorkloadLine,
  selectedModel: ModelPricingEntry,
  costAfterCachingUsd: number
): BatchOptimizationResult {
  const batch = getAvailableBatchPricing(selectedModel.id);
  const batchShare = line.batchablePct / 100;

  if (!batch || !batch.supported) {
    return {
      step: {
        lever: "batch_processing",
        label: "24h Batch Processing",
        applied: false,
        costBeforeUsd: costAfterCachingUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterCachingUsd,
        explanation: `${selectedModel.name} (${selectedModel.provider}) does not support an asynchronous batch discount.`,
      },
      realtimeRemainingCostUsd: costAfterCachingUsd,
      batchRemainingCostUsd: 0,
    };
  }

  if (line.monthlyRequests === 0 || batchShare <= 0) {
    return {
      step: {
        lever: "batch_processing",
        label: "24h Batch Processing",
        applied: false,
        costBeforeUsd: costAfterCachingUsd,
        savingsUsd: 0,
        costAfterUsd: costAfterCachingUsd,
        explanation: "No traffic marked as eligible for 24-hour batching.",
      },
      realtimeRemainingCostUsd: costAfterCachingUsd,
      batchRemainingCostUsd: 0,
    };
  }

  const realtimeRemainingCostUsd = costAfterCachingUsd * (1 - batchShare);
  const batchEligibleBeforeUsd = costAfterCachingUsd * batchShare;
  const discountRate = batch.discountPercent / 100;
  const savingsUsd = batchEligibleBeforeUsd * discountRate;
  const batchRemainingCostUsd = batchEligibleBeforeUsd - savingsUsd;
  const costAfterUsd = realtimeRemainingCostUsd + batchRemainingCostUsd;

  return {
    step: {
      lever: "batch_processing",
      label: "24h Batch Processing",
      applied: true,
      costBeforeUsd: costAfterCachingUsd,
      savingsUsd,
      costAfterUsd,
      explanation: `Applied ${batch.discountPercent}% Batch API discount (${batch.windowHours}h SLA) to ${line.batchablePct}% of remaining traffic.`,
    },
    realtimeRemainingCostUsd,
    batchRemainingCostUsd,
  };
}
