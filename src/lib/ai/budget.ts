import { getModelPricing } from "@/lib/pricing/index";

if (typeof window !== "undefined") {
  throw new Error("budget.ts must only be used on the server.");
}

// Conservative fallback if model ID isn't in catalog (Gemini 2.5 Flash rates)
const DEFAULT_INPUT_USD_PER_1M = 0.3;
const DEFAULT_OUTPUT_USD_PER_1M = 2.5;
const MAX_ESTIMATED_REQUEST_COST_USD = 0.015;

interface DailyBudgetState {
  utcDate: string;
  spentUsd: number;
}

let state: DailyBudgetState = {
  utcDate: getCurrentUtcDate(),
  spentUsd: 0,
};

function getCurrentUtcDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function rollDateIfNeeded(now = new Date()): void {
  const today = getCurrentUtcDate(now);
  if (state.utcDate !== today) {
    state = { utcDate: today, spentUsd: 0 };
  }
}

export interface BudgetCheckResult {
  allowed: boolean;
  spentUsd: number;
  limitUsd: number;
  remainingUsd: number;
}

/**
 * Checks whether the server's hard daily AI spending limit has room for
 * another extraction call, and reserves a conservative ceiling upfront.
 */
export function reserveDailyAiBudget(
  limitUsd: number,
  now = new Date()
): BudgetCheckResult {
  rollDateIfNeeded(now);

  if (state.spentUsd + MAX_ESTIMATED_REQUEST_COST_USD > limitUsd) {
    return {
      allowed: false,
      spentUsd: state.spentUsd,
      limitUsd,
      remainingUsd: Math.max(0, limitUsd - state.spentUsd),
    };
  }

  state.spentUsd += MAX_ESTIMATED_REQUEST_COST_USD;

  return {
    allowed: true,
    spentUsd: state.spentUsd,
    limitUsd,
    remainingUsd: Math.max(0, limitUsd - state.spentUsd),
  };
}

/**
 * Reconciles the upfront reservation with actual Gemini token usage.
 */
export function recordActualAiUsage(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getModelPricing(modelId);
  const inputRate = pricing?.inputPricePer1M ?? DEFAULT_INPUT_USD_PER_1M;
  const outputRate = pricing?.outputPricePer1M ?? DEFAULT_OUTPUT_USD_PER_1M;

  const actualCostUsd =
    (Math.max(0, inputTokens) / 1_000_000) * inputRate +
    (Math.max(0, outputTokens) / 1_000_000) * outputRate;

  // Replace conservative reservation with actual cost
  state.spentUsd = Math.max(
    0,
    state.spentUsd - MAX_ESTIMATED_REQUEST_COST_USD + actualCostUsd
  );

  return actualCostUsd;
}

export function releaseReservedAiBudget(): void {
  state.spentUsd = Math.max(0, state.spentUsd - MAX_ESTIMATED_REQUEST_COST_USD);
}

export function getDailyAiBudgetStatus(
  limitUsd: number,
  now = new Date()
): BudgetCheckResult {
  rollDateIfNeeded(now);
  return {
    allowed: state.spentUsd < limitUsd,
    spentUsd: state.spentUsd,
    limitUsd,
    remainingUsd: Math.max(0, limitUsd - state.spentUsd),
  };
}

export function resetDailyBudgetForTests(): void {
  state = {
    utcDate: getCurrentUtcDate(),
    spentUsd: 0,
  };
}
