import type { Metadata } from "next";
import { APP_NAME } from "@/constants";
import { PricingCatalogView } from "@/components/pricing/pricing-catalog-view";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: `Pricing Intelligence — ${APP_NAME}`,
  description:
    "Verified official LLM pricing, caching, and batching rates across six providers.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 max-w-3xl">
        <Badge variant="secondary" className="mb-3">
          Verified Catalog
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          LLM Pricing Intelligence
        </h1>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
          Official per-1M-token rates, prompt caching rules, and 24-hour batch
          discounts across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek,
          and Groq.
        </p>
      </div>

      <PricingCatalogView />
    </div>
  );
}
