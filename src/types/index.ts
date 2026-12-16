export type LlmProvider = "openai" | "anthropic" | "google" | "other";

export interface WorkloadProfile {
  name: string;
  requestsPerDay: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  cacheHitRate?: number;
}

export interface CostEstimate {
  provider: LlmProvider;
  modelId: string;
  dailyCostUsd: number;
  monthlyCostUsd: number;
}

export interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
