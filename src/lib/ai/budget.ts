import { prisma } from "@/lib/db";
import { getModelPricing } from "@/lib/pricing/index";

if (typeof window !== "undefined") {
  throw new Error("budget.ts must only be used on the server.");
}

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

/**
 * Shared PostgreSQL-backed daily AI budget reservation for serverless deployment.
 * Falls back to in-memory state when DATABASE_URL is unset.
 */
export async function reserveSharedDailyAiBudget(
  limitUsd: number
): Promise<BudgetCheckResult> {
  if (!process.env.DATABASE_URL) {
    return reserveDailyAiBudget(limitUsd);
  }

  const utcDate = getCurrentUtcDate();
  try {
    const row = await prisma.aiDailyBudget.upsert({
      where: { utcDate },
      create: { utcDate, spentUsd: 0 },
      update: {},
    });

    const currentSpent = Number(row.spentUsd);
    if (currentSpent + MAX_ESTIMATED_REQUEST_COST_USD > limitUsd) {
      return {
        allowed: false,
        spentUsd: currentSpent,
        limitUsd,
        remainingUsd: Math.max(0, limitUsd - currentSpent),
      };
    }

    const updated = await prisma.aiDailyBudget.update({
      where: { utcDate },
      data: {
        spentUsd: { increment: MAX_ESTIMATED_REQUEST_COST_USD },
      },
    });
    const nextSpent = Number(updated.spentUsd);

    return {
      allowed: true,
      spentUsd: nextSpent,
      limitUsd,
      remainingUsd: Math.max(0, limitUsd - nextSpent),
    };
  } catch {
    return reserveDailyAiBudget(limitUsd);
  }
}

export async function releaseSharedReservedAiBudget(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    releaseReservedAiBudget();
    return;
  }

  const utcDate = getCurrentUtcDate();
  try {
    await prisma.aiDailyBudget.update({
      where: { utcDate },
      data: {
        spentUsd: { decrement: MAX_ESTIMATED_REQUEST_COST_USD },
      },
    });
  } catch {
    releaseReservedAiBudget();
  }
}

export function resetDailyBudgetForTests(): void {
  state = {
    utcDate: getCurrentUtcDate(),
    spentUsd: 0,
  };
}
