import type {
  ModelPricingEntry,
  ModelTier,
  ProviderId,
} from "@/lib/pricing/schemas";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/validations/workload";

export type OptimizationLeverId =
  | "model_downgrade"
  | "prompt_caching"
  | "batch_processing"
  | "routing_optimization"
  | "committed_capacity";

export interface MonthlyCostBreakdown {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  inputCostUsd: number;
  outputCostUsd: number;
  totalMonthlyCostUsd: number;
}

export interface ModelRecommendation {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  inputCostUsd: number;
  outputCostUsd: number;
  estimatedMonthlyCostUsd: number;
  savingsVsCurrentUsd: number;
  qualityTier: ModelTier;
  tradeOff: string;
  reason: string;
}

export interface LeverStepResult {
  lever: OptimizationLeverId;
  label: string;
  applied: boolean;
  costBeforeUsd: number;
  savingsUsd: number;
  costAfterUsd: number;
  explanation: string;
}

export interface RoutingGroupBreakdown {
  simpleTrafficPct: number;
  complexTrafficPct: number;
  simpleModelId: string;
  simpleModelName: string;
  complexModelId: string;
  complexModelName: string;
  simpleGroupCostUsd: number;
  complexGroupCostUsd: number;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  baseline: MonthlyCostBreakdown;
  selectedModel: ModelPricingEntry;
  topRecommendations: ModelRecommendation[];
  routingBreakdown: RoutingGroupBreakdown | null;
  steps: LeverStepResult[];
  optimizedMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  savingsPercentage: number;
}

export interface OptimizationLeverSummary {
  lever: OptimizationLeverId;
  label: string;
  totalSavingsUsd: number;
  shareOfSavingsPct: number;
}

export interface PricingSourceReference {
  provider: ProviderId;
  modelId: string;
  modelName: string;
  officialPricingUrl: string;
  lastVerifiedDate: string;
}

export interface OptimizationOptions {
  routingSimpleTrafficPct?: number; // Default 0.40 (40%)
  committedCapacityDiscountPct?: number; // Default 0.20 (20%)
}

export interface OptimizationReport {
  currentMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercentage: number;
  status: "optimized_savings_found" | "already_optimized";
  honestResultMessage: string;
  suggestPriceDropAlerts: boolean;
  highlightCommittedCapacity: boolean;
  perLineBreakdown: LineOptimizationResult[];
  savingsByLever: OptimizationLeverSummary[];
  recommendedModels: ModelRecommendation[];
  assumptions: string[];
  pricingSources: PricingSourceReference[];
  pricingVerifiedDate: string;
}

export class MissingPricingError extends Error {
  readonly modelId: string;

  constructor(modelId: string) {
    super(`Pricing data not found for model "${modelId}".`);
    this.name = "MissingPricingError";
    this.modelId = modelId;
  }
}

export class CalculationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalculationValidationError";
  }
}

export function roundUsd(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function assertValidWorkloadLine(line: WorkloadLine): void {
  if (!Number.isFinite(line.monthlyRequests) || line.monthlyRequests < 0) {
    throw new CalculationValidationError(
      `Invalid monthlyRequests (${line.monthlyRequests}) for workload "${line.id}".`
    );
  }
  if (!Number.isFinite(line.avgInputTokens) || line.avgInputTokens < 0) {
    throw new CalculationValidationError(
      `Invalid avgInputTokens (${line.avgInputTokens}) for workload "${line.id}".`
    );
  }
  if (!Number.isFinite(line.avgOutputTokens) || line.avgOutputTokens < 0) {
    throw new CalculationValidationError(
      `Invalid avgOutputTokens (${line.avgOutputTokens}) for workload "${line.id}".`
    );
  }
  if (
    !Number.isFinite(line.repeatedPrefixPct) ||
    line.repeatedPrefixPct < 0 ||
    line.repeatedPrefixPct > 100
  ) {
    throw new CalculationValidationError(
      `Invalid repeatedPrefixPct (${line.repeatedPrefixPct}) for workload "${line.id}".`
    );
  }
  if (
    !Number.isFinite(line.batchablePct) ||
    line.batchablePct < 0 ||
    line.batchablePct > 100
  ) {
    throw new CalculationValidationError(
      `Invalid batchablePct (${line.batchablePct}) for workload "${line.id}".`
    );
  }
}
