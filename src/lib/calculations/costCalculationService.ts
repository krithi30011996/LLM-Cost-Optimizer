import { getModelById } from "@/lib/pricing/index";
import type { ModelPricingEntry } from "@/lib/pricing/schemas";
import type { WorkloadLine } from "@/lib/validations/workload";
import {
  MissingPricingError,
  assertValidWorkloadLine,
  type MonthlyCostBreakdown,
} from "@/lib/calculations/types";

const ONE_MILLION = 1_000_000;

/**
 * Computes exact unrounded monthly input, output, and total USD cost
 * for a workload line using verified pricing.
 */
export function calculateMonthlyCost(
  line: WorkloadLine,
  modelOverride?: ModelPricingEntry
): MonthlyCostBreakdown {
  assertValidWorkloadLine(line);

  const model = modelOverride ?? getModelById(line.model);
  if (!model) {
    throw new MissingPricingError(line.model);
  }

  const monthlyInputTokens = line.monthlyRequests * line.avgInputTokens;
  const monthlyOutputTokens = line.monthlyRequests * line.avgOutputTokens;

  const inputCostUsd =
    (monthlyInputTokens / ONE_MILLION) * model.inputPricePer1M;
  const outputCostUsd =
    (monthlyOutputTokens / ONE_MILLION) * model.outputPricePer1M;
  const totalMonthlyCostUsd = inputCostUsd + outputCostUsd;

  return {
    modelId: model.id,
    modelName: model.name,
    provider: model.provider,
    monthlyRequests: line.monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCostUsd,
    outputCostUsd,
    totalMonthlyCostUsd,
  };
}
