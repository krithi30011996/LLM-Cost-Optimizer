import { getAvailableCachingPricing } from "@/lib/pricing/index";
import type { ModelPricingEntry, ProviderId } from "@/lib/pricing/schemas";
import type { WorkloadLine } from "@/lib/validations/workload";
import type {
  LeverStepResult,
  MonthlyCostBreakdown,
} from "@/lib/calculations/types";

const ONE_MILLION = 1_000_000;
const HOURS_PER_MONTH = 720;
const FIVE_MIN_TTL_REFRESHES_PER_HOUR = 12;

const PROVIDER_MIN_CACHED_PREFIX_TOKENS: Record<ProviderId, number> = {
  openai: 1_024,
  anthropic: 1_024,
  google: 2_048,
  mistral: 1_024,
  deepseek: 64,
  groq: Number.POSITIVE_INFINITY,
};

export interface CachingOptimizationResult {
  step: LeverStepResult;
  remainingInputCostUsd: number;
  remainingOutputCostUsd: number;
}

/**
 * Step 3: Calculates prompt caching savings on the selected model's input cost.
 * Accounts for provider-specific caching support, minimum prefix token thresholds,
 * cache read discounts, and cache write surcharges (where applicable).
 */
export function calculateCachingSavings(
  line: WorkloadLine,
  selectedModel: ModelPricingEntry,
  currentCost: MonthlyCostBreakdown
): CachingOptimizationResult {
  const costBeforeUsd = currentCost.totalMonthlyCostUsd;
  const caching = getAvailableCachingPricing(selectedModel.id);

  if (!caching || !caching.supported) {
    return {
      step: {
        lever: "prompt_caching",
        label: "Prompt Caching",
        applied: false,
        costBeforeUsd,
        savingsUsd: 0,
        costAfterUsd: costBeforeUsd,
        explanation: `${selectedModel.name} (${selectedModel.provider}) does not support prompt caching.`,
      },
      remainingInputCostUsd: currentCost.inputCostUsd,
      remainingOutputCostUsd: currentCost.outputCostUsd,
    };
  }

  if (line.monthlyRequests === 0 || line.repeatedPrefixPct <= 0) {
    return {
      step: {
        lever: "prompt_caching",
        label: "Prompt Caching",
        applied: false,
        costBeforeUsd,
        savingsUsd: 0,
        costAfterUsd: costBeforeUsd,
        explanation: "No repeated input prefix traffic eligible for caching.",
      },
      remainingInputCostUsd: currentCost.inputCostUsd,
      remainingOutputCostUsd: currentCost.outputCostUsd,
    };
  }

  const repeatedTokensPerRequest =
    line.avgInputTokens * (line.repeatedPrefixPct / 100);
  const minTokens = PROVIDER_MIN_CACHED_PREFIX_TOKENS[selectedModel.provider];

  if (repeatedTokensPerRequest < minTokens) {
    return {
      step: {
        lever: "prompt_caching",
        label: "Prompt Caching",
        applied: false,
        costBeforeUsd,
        savingsUsd: 0,
        costAfterUsd: costBeforeUsd,
        explanation: `Repeated prefix (${Math.round(repeatedTokensPerRequest)} tokens) is below ${selectedModel.provider}'s ${minTokens}-token cache minimum.`,
      },
      remainingInputCostUsd: currentCost.inputCostUsd,
      remainingOutputCostUsd: currentCost.outputCostUsd,
    };
  }

  const cachedTokensMonthly =
    currentCost.monthlyInputTokens * (line.repeatedPrefixPct / 100);
  const uncachedPrefixCostUsd =
    (cachedTokensMonthly / ONE_MILLION) * selectedModel.inputPricePer1M;
  const cacheReadCostUsd =
    (cachedTokensMonthly / ONE_MILLION) * caching.cacheReadPricePer1M;

  // Providers with explicit cache write charges (e.g., Anthropic 5-min TTL)
  let cacheWriteCostUsd = 0;
  if (
    caching.cacheWrite5mPricePer1M !== null &&
    caching.cacheWrite5mPricePer1M > 0
  ) {
    const monthlyCacheWrites = Math.min(
      line.monthlyRequests,
      HOURS_PER_MONTH * FIVE_MIN_TTL_REFRESHES_PER_HOUR
    );
    cacheWriteCostUsd =
      ((monthlyCacheWrites * repeatedTokensPerRequest) / ONE_MILLION) *
      caching.cacheWrite5mPricePer1M;
  }

  const netSavingsUsd = Math.max(
    0,
    uncachedPrefixCostUsd - (cacheReadCostUsd + cacheWriteCostUsd)
  );

  if (netSavingsUsd <= 0) {
    return {
      step: {
        lever: "prompt_caching",
        label: "Prompt Caching",
        applied: false,
        costBeforeUsd,
        savingsUsd: 0,
        costAfterUsd: costBeforeUsd,
        explanation:
          "Cache write overhead exceeds read savings at current request volume.",
      },
      remainingInputCostUsd: currentCost.inputCostUsd,
      remainingOutputCostUsd: currentCost.outputCostUsd,
    };
  }

  const remainingInputCostUsd = Math.max(
    0,
    currentCost.inputCostUsd - netSavingsUsd
  );
  const costAfterUsd = remainingInputCostUsd + currentCost.outputCostUsd;

  return {
    step: {
      lever: "prompt_caching",
      label: "Prompt Caching",
      applied: true,
      costBeforeUsd,
      savingsUsd: netSavingsUsd,
      costAfterUsd,
      explanation: `Cached ${line.repeatedPrefixPct}% repeated input prefix on ${selectedModel.name} at $${caching.cacheReadPricePer1M}/1M read rate.`,
    },
    remainingInputCostUsd,
    remainingOutputCostUsd: currentCost.outputCostUsd,
  };
}
