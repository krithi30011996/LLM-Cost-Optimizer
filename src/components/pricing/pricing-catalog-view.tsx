"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, Search, XCircle } from "lucide-react";
import {
  MODEL_PRICING_CATALOG,
  PRICING_LAST_VERIFIED_DATE,
  PROVIDERS,
} from "@/lib/pricing/data";
import type { ProviderId } from "@/lib/pricing/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function PricingCatalogView() {
  const [selectedProvider, setSelectedProvider] = useState<ProviderId | "all">(
    "all"
  );
  const [query, setQuery] = useState("");

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODEL_PRICING_CATALOG.filter((m) => {
      if (selectedProvider !== "all" && m.provider !== selectedProvider) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      );
    });
  }, [selectedProvider, query]);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Filter by provider"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedProvider === "all"}
            onClick={() => setSelectedProvider("all")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
              selectedProvider === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            All Providers ({MODEL_PRICING_CATALOG.length})
          </button>
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={selectedProvider === p.id}
              onClick={() => setSelectedProvider(p.id)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                selectedProvider === p.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/70 bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 h-4 w-4"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search models..."
            aria-label="Search models"
            className="pl-9"
          />
        </div>
      </div>

      {/* Model Grid or Empty State */}
      {filteredModels.length === 0 ? (
        <Card className="border-border border-dashed">
          <CardHeader className="text-center">
            <CardTitle className="text-base">
              No models match your filters
            </CardTitle>
            <CardDescription>
              Try clearing your search query or selecting All Providers.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedProvider("all");
                setQuery("");
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredModels.map((m) => (
            <Card
              key={m.id}
              className="border-border/70 hover:border-border flex flex-col justify-between transition-all"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[11px] capitalize">
                    {m.provider}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px] capitalize">
                    {m.quality.tier}
                  </Badge>
                </div>
                <CardTitle className="mt-2 text-base">{m.name}</CardTitle>
                <CardDescription className="font-mono text-xs">
                  {m.id} · {(m.contextWindow / 1000).toLocaleString()}K context
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-xs">
                <div className="bg-muted/40 grid grid-cols-2 gap-2 rounded-lg p-2.5 font-mono">
                  <div>
                    <span className="text-muted-foreground block text-[10px]">
                      Input / 1M
                    </span>
                    <span className="font-semibold">${m.inputPricePer1M}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">
                      Output / 1M
                    </span>
                    <span className="font-semibold">${m.outputPricePer1M}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Prompt Caching
                    </span>
                    {m.caching.supported ? (
                      <span className="inline-flex items-center gap-1 font-mono text-emerald-500">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        ${m.caching.cacheReadPricePer1M}/1M read
                      </span>
                    ) : (
                      <span className="text-muted-foreground inline-flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Unsupported
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">24h Batch API</span>
                    {m.batch.supported ? (
                      <span className="inline-flex items-center gap-1 font-mono text-emerald-500">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        {m.batch.discountPercent}% off
                      </span>
                    ) : (
                      <span className="text-muted-foreground inline-flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Unsupported
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-border/50 flex items-center justify-between border-t pt-2.5">
                  <span className="text-muted-foreground text-[11px]">
                    Verified {PRICING_LAST_VERIFIED_DATE}
                  </span>
                  <a
                    href={m.officialPricingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
