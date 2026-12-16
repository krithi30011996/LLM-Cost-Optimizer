import type { Metadata } from "next";
import { APP_NAME } from "@/constants";
import { Badge } from "@/components/ui/badge";
import { WorkloadAnalyzer } from "@/components/workload/workload-analyzer";

export const metadata: Metadata = {
  title: `Workload Analyzer — ${APP_NAME}`,
  description:
    "Configure multi-line LLM workloads across providers, token volumes, prompt caching, and batching tolerance.",
};

export default function AnalyzePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 max-w-3xl">
        <Badge variant="secondary" className="mb-3">
          Workload Analyzer
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Model Your AI Workloads
        </h1>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed sm:text-base">
          Add one or more workload lines below to capture your current provider,
          model, token profile, quality constraints, prompt caching prefix, and
          24-hour batching eligibility.
        </p>
      </div>

      <WorkloadAnalyzer />
    </div>
  );
}
