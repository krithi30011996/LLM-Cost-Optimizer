import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileBarChart2,
  Layers,
} from "lucide-react";
import { APP_NAME } from "@/constants";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `Saved Reports — ${APP_NAME}`,
  description: "Browse saved LLM cost optimization reports.",
};

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function ReportsListContent() {
  await connection();
  let reports: Array<{
    shareId: string;
    currentMonthlyCostUsd: unknown;
    optimizedMonthlyCostUsd: unknown;
    monthlySavingsUsd: unknown;
    savingsPercentage: unknown;
    status: string;
    createdAt: Date;
    _count: { lines: number };
  }> = [];
  let dbUnavailable = false;

  if (!process.env.DATABASE_URL) {
    dbUnavailable = true;
  } else {
    try {
      reports = await prisma.workloadReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          shareId: true,
          currentMonthlyCostUsd: true,
          optimizedMonthlyCostUsd: true,
          monthlySavingsUsd: true,
          savingsPercentage: true,
          status: true,
          createdAt: true,
          _count: {
            select: { lines: true },
          },
        },
      });
    } catch {
      dbUnavailable = true;
    }
  }

  if (dbUnavailable) {
    return (
      <Card className="border-border border-dashed">
        <CardHeader className="text-center">
          <div className="bg-muted mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg">
            <FileBarChart2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-base">
            Database Persistence Not Connected
          </CardTitle>
          <CardDescription className="mx-auto max-w-md">
            Configure <code className="font-mono text-xs">DATABASE_URL</code>{" "}
            and run{" "}
            <code className="font-mono text-xs">npx prisma db push</code> to
            store and browse saved cost optimization reports.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pb-8">
          <Link
            href="/analyze"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            Analyze Workloads
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (reports.length === 0) {
    return (
      <Card className="border-border border-dashed">
        <CardHeader className="text-center">
          <div className="bg-muted mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg">
            <FileBarChart2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-base">No saved reports yet</CardTitle>
          <CardDescription className="mx-auto max-w-md">
            Run an optimization pass on the Workload Analyzer and save your
            results to generate shareable report links.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pb-8">
          <Link
            href="/analyze"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            Create First Report
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => {
        const monthlySavings = Number(r.monthlySavingsUsd);
        const optimizedCost = Number(r.optimizedMonthlyCostUsd);
        const pct = Number(r.savingsPercentage);

        return (
          <Card
            key={r.shareId}
            className="border-border/70 hover:border-primary/40 flex flex-col justify-between transition-all hover:shadow-sm"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {r.shareId}
                </Badge>
                <Badge
                  variant={
                    r.status === "already_optimized" ? "secondary" : "default"
                  }
                  className="font-mono text-[11px]"
                >
                  {pct}% saved
                </Badge>
              </div>
              <CardTitle className="text-primary mt-2 font-mono text-xl">
                {formatUsd(monthlySavings)}/mo saved
              </CardTitle>
              <CardDescription className="font-mono text-xs">
                Optimized spend: {formatUsd(optimizedCost)}/mo
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="text-muted-foreground flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {r._count.lines} workload(s)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {r.createdAt.toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Link
                  href={`/report/${r.shareId}`}
                  className={cn(
                    buttonVariants({ size: "sm", variant: "secondary" }),
                    "w-full gap-1.5"
                  )}
                >
                  View Report
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Saved Cost Reports
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Shareable, PII-stripped optimization reports stored in PostgreSQL.
          </p>
        </div>

        <Link
          href="/analyze"
          className={cn(buttonVariants({ size: "sm" }), "gap-1.5 self-start")}
        >
          New Analysis
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="border-border/60 bg-card/50 h-48 animate-pulse rounded-xl border"
              />
            ))}
          </div>
        }
      >
        <ReportsListContent />
      </Suspense>
    </div>
  );
}
