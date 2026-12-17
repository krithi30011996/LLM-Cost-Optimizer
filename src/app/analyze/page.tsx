import type { Metadata } from "next";
import { APP_NAME } from "@/constants";
import { Badge } from "@/components/ui/badge";
import { WorkloadAnalyzer } from "@/components/workload/workload-analyzer";

export const metadata: Metadata = {
  title: `Optimize Your AI Workloads — ${APP_NAME}`,
  description:
    "Understand your current AI spending and discover smarter, more cost-effective alternatives.",
};

export default function AnalyzePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 max-w-3xl">
        <Badge
          variant="secondary"
          className="border-primary/20 bg-primary/10 text-primary mb-3 rounded-md border"
        >
          Workload Analyzer
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Optimize Your AI Workloads
        </h1>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed sm:text-base">
          Understand your current AI spending and discover smarter, more
          cost-effective alternatives.
        </p>
      </div>

      <WorkloadAnalyzer />
    </div>
  );
}
