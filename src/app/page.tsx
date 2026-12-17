import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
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
import { ExampleSavingsChart } from "@/components/charts/example-savings-chart";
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
      "Export or share sanitized /report/[id] links with dynamic Open Graph cards and official provider pricing citations.",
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
      "Models exact cache read discounts, minimum prefix thresholds, and write surcharges (including Anthropic TTL writes vs. OpenAI auto-caching).",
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

const WHY_TOKENWISE = [
  {
    title: "No Double-Counting",
    description:
      "Most calculators naively add caching + batching + downgrade percentages. TokenWise chains each lever sequentially on remaining spend.",
  },
  {
    title: "Honest Thresholds",
    description:
      "If potential savings are below $50/month, TokenWise tells you clearly and recommends price-drop alerts instead of forcing downgrades.",
  },
  {
    title: "Official Pricing Citations",
    description:
      "Every rate is tied to an official provider pricing URL and verification date—never invented or assumed uniform across vendors.",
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
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_60%)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12">
          <div className="animate-fade-in-up lg:col-span-6">
            <Badge
              variant="secondary"
              className="border-primary/20 bg-primary/10 text-primary mb-5 gap-1.5 border px-3 py-1"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Infrastructure Cost Intelligence</span>
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Stop Overpaying for AI.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              TokenWise analyzes your LLM workloads across six providers and
              pinpoints non-overlapping opportunities to cut API costs through
              model tiering, prompt caching, 24-hour batching, and routing.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/analyze"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 shadow-sm"
                )}
              >
                Optimize My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" })
                )}
              >
                Explore How It Works
              </Link>
            </div>
          </div>

          <div className="animate-fade-in-up lg:col-span-6">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* Supported Provider Ecosystem */}
      <section className="border-border/60 bg-muted/20 border-b">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Verified Pricing Ecosystem
            </p>
            <Link
              href="/pricing"
              className="text-primary text-xs font-medium hover:underline"
            >
              Inspect live pricing catalog &rarr;
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {providers.map((provider) => (
              <Link
                key={provider.id}
                href="/pricing"
                className="border-border/70 bg-card/70 hover:border-primary/40 hover:bg-card rounded-lg border px-3.5 py-2.5 transition-all"
              >
                <p className="text-xs font-semibold">{provider.name}</p>
                <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
                  Verified rates
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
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

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <Card
              key={item.step}
              className="border-border/70 hover:border-primary/40 shadow-xs transition-all hover:-translate-y-0.5"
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

      {/* Capabilities */}
      <section
        id="features"
        className="border-border/60 bg-muted/20 scroll-mt-20 border-y"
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

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="border-border/70 hover:border-border transition-all hover:shadow-sm"
                >
                  <CardHeader>
                    <div className="bg-primary/10 text-primary border-primary/20 mb-2 flex h-9 w-9 items-center justify-center rounded-lg border">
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

      {/* Example Savings Visualization */}
      <section
        id="example-savings"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="mb-8 max-w-2xl">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            Sample Visualization
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            See where token spend concentrates
          </h2>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            A representative illustration showing how separating workloads
            exposes high-leverage savings.
          </p>
        </div>

        <ExampleSavingsChart />
      </section>

      {/* Why TokenWise */}
      <section className="border-border/60 bg-muted/20 border-t">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              Why TokenWise
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              FinOps rigor instead of inflated percentages
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WHY_TOKENWISE.map((item) => (
              <div
                key={item.title}
                className="border-border/70 bg-card rounded-xl border p-5"
              >
                <CheckCircle2
                  className="text-primary mb-3 h-5 w-5"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ & Final CTA */}
      <section id="faq" className="border-border/60 scroll-mt-20 border-t">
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

          <div className="border-border/70 bg-card mt-14 rounded-2xl border p-8 text-center shadow-sm">
            <h3 className="text-xl font-bold sm:text-2xl">
              Ready to audit your LLM spend?
            </h3>
            <p className="text-muted-foreground mx-auto mt-2 max-w-lg text-sm">
              Run a deterministic optimization pass across your workloads in
              under two minutes—no account required.
            </p>
            <div className="mt-6">
              <Link
                href="/analyze"
                className={cn(buttonVariants({ size: "lg" }), "gap-2")}
              >
                Optimize My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
