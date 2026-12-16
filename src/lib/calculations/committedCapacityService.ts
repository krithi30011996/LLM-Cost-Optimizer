import type { LeverStepResult } from "@/lib/calculations/types";

export const METERLINE_COMMITTED_DISCOUNT_PCT = 0.2;

/**
 * Step 6: Applies Meterline's assumed flat 20% committed capacity discount
 * to the remaining eligible cost after all workload-level optimizations.
 * Note: This is an assignment assumption, not a verified provider rate.
 */
export function calculateCommittedCapacityDiscount(
  remainingCostUsd: number,
  discountRate = METERLINE_COMMITTED_DISCOUNT_PCT
): LeverStepResult {
  const clampedRate = Math.min(1, Math.max(0, discountRate));

  if (remainingCostUsd <= 0 || clampedRate <= 0) {
    return {
      lever: "committed_capacity",
      label: "Meterline Committed Capacity (20%)",
      applied: false,
      costBeforeUsd: remainingCostUsd,
      savingsUsd: 0,
      costAfterUsd: remainingCostUsd,
      explanation:
        "No remaining spend eligible for committed capacity discount.",
    };
  }

  const savingsUsd = remainingCostUsd * clampedRate;
  const costAfterUsd = remainingCostUsd - savingsUsd;
  const pct = Math.round(clampedRate * 100);

  return {
    lever: "committed_capacity",
    label: `Meterline Committed Capacity (${pct}%)`,
    applied: true,
    costBeforeUsd: remainingCostUsd,
    savingsUsd,
    costAfterUsd,
    explanation: `Applied Meterline's assumed flat ${pct}% committed capacity discount to remaining eligible spend (assignment assumption).`,
  };
}
