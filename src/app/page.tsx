import { BarChart3, Cpu, Database, ShieldCheck } from "lucide-react";
import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE } from "@/constants";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FOUNDATION_PILLARS = [
  {
    title: "AI Workload Extraction",
    description:
      "Server-side Gemini API pipeline with Zod schema validation for structured workload parsing.",
    icon: Cpu,
  },
  {
    title: "Cost & Pricing Engine",
    description:
      "Modular pricing tables and deterministic token cost calculations across LLM providers.",
    icon: BarChart3,
  },
  {
    title: "PostgreSQL + Prisma",
    description:
      "Neon serverless PostgreSQL persistence with singleton Prisma Client and typed queries.",
    icon: Database,
  },
  {
    title: "Security & Scale",
    description:
      "Strict server-only secret boundaries, input validation, and stateless API routes.",
    icon: ShieldCheck,
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <Badge variant="outline" className="mb-4">
          {APP_NAME} · {APP_TAGLINE}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
          Optimize LLM API Spend with Precision
        </h1>
        <p className="text-muted-foreground mt-4 text-base sm:text-lg">
          {APP_DESCRIPTION}
        </p>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FOUNDATION_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Card key={pillar.title}>
              <CardHeader>
                <div className="bg-muted mb-2 flex h-9 w-9 items-center justify-center rounded-md">
                  <Icon className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">{pillar.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{pillar.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
