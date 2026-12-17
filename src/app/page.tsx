import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Cpu,
  DatabaseZap,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { getAllProviders } from "@/lib/pricing/index";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FaqSection } from "@/components/landing/faq-section";
import { HeroPreview } from "@/components/landing/hero-preview";
import { cn } from "@/lib/utils";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Capture Your Workloads",
    description:
      "Describe traffic in plain English with Gemini extraction or enter exact request volumes, token shapes, and quality floors.",
  },
  {
    step: "02",
    title: "Run Sequential Optimization",
    description:
      "Our deterministic TypeScript engine evaluates model tiering, prompt caching, 24h batching, and routing without double-counting.",
  },
  {
    step: "03",
    title: "Share Defensible Reports",
    description:
      "Save and share PII-stripped /report/[id] links with dynamic Open Graph cards and official provider pricing citations.",
  },
] as const;

const FEATURES = [
  {
    title: "Multi-Workload Modeling",
    description:
      "Model chat, RAG, classification, code generation, and agentic pipelines separately instead of guessing a single blended average.",
    icon: Layers,
  },
  {
    title: "Provider-Specific Caching",
    description:
      "Models exact cache read discounts, minimum prefix thresholds, and write surcharges (Anthropic TTL writes vs. OpenAI auto-caching).",
    icon: DatabaseZap,
  },
  {
    title: "24-Hour Batch Eligibility",
    description:
      "Applies verified Batch API discounts strictly to asynchronous traffic shares while keeping real-time requests isolated.",
    icon: Clock,
  },
  {
    title: "Verified 6-Provider Catalog",
    description:
      "Compare OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq hosted open-weight models from one audited catalog.",
    icon: Cpu,
  },
  {
    title: "Quality-Tier Guardrails",
    description:
      "Enforces frontier-only, good-enough, or cheapest-that-works constraints so optimizations never degrade critical workflows.",
    icon: ShieldCheck,
  },
  {
    title: "Zero-Math-Hallucination AI",
    description:
      "Gemini extracts structured fields with explicit null & confidence flags; all financial math runs deterministically in TypeScript.",
    icon: SlidersHorizontal,
  },
] as const;

export default function HomePage() {
  const providers = getAllProviders();

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="border-border/60 relative overflow-hidden border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.09),transparent_55%)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Badge
              variant="secondary"
              className="border-primary/20 bg-primary/10 text-primary mb-5 gap-1.5 rounded-md border px-2.5 py-1 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Infrastructure Cost Intelligence</span>
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Stop Overpaying for AI.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              TokenWise analyzes your LLM workloads across six providers and
              identifies non-overlapping opportunities to reduce API costs
              through model tiering, prompt caching, 24-hour batching, and
              routing.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/analyze"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 rounded-lg shadow-sm"
                )}
              >
                Optimize My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "rounded-lg"
                )}
              >
                See How It Works
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* Six AI Provider Cards */}
      <section className="border-border/60 bg-muted/15 border-b">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                Supported Providers
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight">
                Six verified pricing ecosystems in one catalog
              </h2>
            </div>
            <Link
              href="/pricing"
              className="text-primary text-xs font-medium hover:underline"
            >
              Inspect full pricing catalog &rarr;
            </Link>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((provider) => (
              <Link
                key={provider.id}
                href="/pricing"
                className="border-border/70 bg-card hover:border-primary/40 group rounded-lg border p-4 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="group-hover:text-primary text-sm font-semibold transition-colors">
                    {provider.name}
                  </h3>
                  <span className="text-muted-foreground font-mono text-[10px] uppercase">
                    {provider.id}
                  </span>
                </div>
                <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
                  {provider.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Three-Step How It Works */}
      <section
        id="how-it-works"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="max-w-2xl">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            How It Works
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            From raw API traffic to defensible optimization plans
          </h2>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Three focused steps built for engineering leads and technical
            founders.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <Card
              key={item.step}
              className="border-border/70 hover:border-primary/40 rounded-lg shadow-xs transition-colors"
            >
              <CardHeader>
                <span className="text-primary font-mono text-xs font-semibold">
                  STEP {item.step}
                </span>
                <CardTitle className="mt-1 text-lg">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {item.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Feature Cards */}
      <section
        id="features"
        className="border-border/60 bg-muted/15 scroll-mt-20 border-y"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Built for production AI economics
            </h2>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
              Model the nuances that actually drive LLM bills: token ratios,
              cache TTLs, latency tolerance, and quality floors.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="border-border/70 hover:border-border rounded-lg transition-colors"
                >
                  <CardHeader>
                    <div className="bg-primary/10 text-primary border-primary/20 mb-2 flex h-9 w-9 items-center justify-center rounded-md border">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Accordion & Final CTA */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-8 text-center">
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              FAQ
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Common questions
            </h2>
          </div>

          <FaqSection />

          <div className="border-border/70 bg-card mt-12 rounded-xl border p-8 text-center">
            <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
              Ready to audit your LLM spend?
            </h3>
            <p className="text-muted-foreground mx-auto mt-2 max-w-lg text-sm">
              Run a deterministic optimization pass across your workloads in
              under two minutes—no account required.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/analyze"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 rounded-lg"
                )}
              >
                Optimize My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "rounded-lg"
                )}
              >
                See How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
