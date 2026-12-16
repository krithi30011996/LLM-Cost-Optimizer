import { MODEL_PRICING_CATALOG, PROVIDERS } from "@/lib/pricing/data";
import type {
  BatchPricing,
  CachingPricing,
  ModelPricingEntry,
  ProviderId,
  ProviderOption,
} from "@/lib/pricing/schemas";

export function getAllProviders(): readonly ProviderOption[] {
  return PROVIDERS;
}

export function getProviderById(id: ProviderId): ProviderOption | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function getModelsByProvider(provider: ProviderId): ModelPricingEntry[] {
  return MODEL_PRICING_CATALOG.filter((model) => model.provider === provider);
}

export function getModelById(modelId: string): ModelPricingEntry | undefined {
  return MODEL_PRICING_CATALOG.find((model) => model.id === modelId);
}

export function getModelPricing(
  modelId: string
): Pick<
  ModelPricingEntry,
  | "id"
  | "provider"
  | "inputPricePer1M"
  | "outputPricePer1M"
  | "lastVerifiedDate"
  | "officialPricingUrl"
> | null {
  const model = getModelById(modelId);
  if (!model) return null;

  return {
    id: model.id,
    provider: model.provider,
    inputPricePer1M: model.inputPricePer1M,
    outputPricePer1M: model.outputPricePer1M,
    lastVerifiedDate: model.lastVerifiedDate,
    officialPricingUrl: model.officialPricingUrl,
  };
}

export function getAvailableCachingPricing(
  modelId: string
): CachingPricing | null {
  const model = getModelById(modelId);
  return model ? model.caching : null;
}

export function getAvailableBatchPricing(modelId: string): BatchPricing | null {
  const model = getModelById(modelId);
  return model ? model.batch : null;
}

export function getDefaultModelForProvider(provider: ProviderId): string {
  const firstModel = getModelsByProvider(provider)[0];
  return firstModel ? firstModel.id : "";
}

export function isValidProviderModelPair(
  provider: ProviderId,
  modelId: string
): boolean {
  return MODEL_PRICING_CATALOG.some(
    (m) => m.provider === provider && m.id === modelId
  );
}
