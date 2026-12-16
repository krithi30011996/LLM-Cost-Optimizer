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
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ExampleSavingsChart } from "@/components/charts/example-savings-chart";
import { FaqSection } from "@/components/landing/faq-section";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Define Your Workloads",
    description:
      "Break down your AI traffic by provider, model, request volume, token shape, task type, and quality constraints.",
  },
  {
    step: "02",
    title: "Capture Caching & Latency",
    description:
      "Specify repeated prompt prefixes eligible for prompt caching and asynchronous traffic that can wait up to 24 hours.",
  },
  {
    step: "03",
    title: "Pinpoint Optimization Levers",
    description:
      "Prepare structured workload profiles for cross-provider model routing, caching, and batching comparisons.",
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
    title: "Prompt Caching Readiness",
    description:
      "Account for static system prompts and shared context prefixes to surface caching opportunities across supported models.",
    icon: DatabaseZap,
  },
  {
    title: "24-Hour Batch Eligibility",
    description:
      "Separate latency-sensitive user requests from offline jobs that can leverage discounted asynchronous batch APIs.",
    icon: Clock,
  },
  {
    title: "Centralized Model Catalog",
    description:
      "Compare OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight Llama models from one unified catalog.",
    icon: Cpu,
  },
  {
    title: "Quality-Tier Guardrails",
    description:
      "Tag each workload as frontier-required, good-enough, or cheapest-that-works so optimizations never compromise critical UX.",
    icon: ShieldCheck,
  },
  {
    title: "Persistent Local Workspace",
    description:
      "Your multi-line workload configuration is saved automatically in your browser so you can refine estimates across sessions.",
    icon: SlidersHorizontal,
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="border-border/60 relative overflow-hidden border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(120,119,198,0.12),transparent_60%)]"
        />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-5 gap-1.5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Infrastructure Cost Intelligence</span>
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Stop Overpaying for Every LLM Token
            </h1>
            <p className="text-muted-foreground mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
              TokenWise helps engineering teams map real AI workloads, quantify
              prompt caching and batching potential, and evaluate model
              alternatives across OpenAI, Anthropic, Gemini, Mistral, DeepSeek,
              and Llama.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/analyze"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full gap-2 sm:w-auto"
                )}
              >
                Analyze My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full sm:w-auto"
                )}
              >
                How It Works
              </Link>
            </div>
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
            From raw API traffic to structured optimization levers
          </h2>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Three focused steps to capture the true shape of your LLM spend.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <Card key={item.step} className="border-border/70 shadow-xs">
              <CardHeader>
                <span className="text-muted-foreground font-mono text-xs font-semibold">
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

      {/* Features */}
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
              Built for production AI workloads
            </h2>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
              Capture the nuances that actually drive LLM bills: token ratios,
              static prefixes, latency tolerance, and quality floors.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="border-border/70 transition-shadow hover:shadow-sm"
                >
                  <CardHeader>
                    <div className="bg-muted border-border/60 mb-2 flex h-9 w-9 items-center justify-center rounded-lg border">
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
            A representative illustration of how breaking workloads into
            specialized lines exposes high-leverage cost reductions.
          </p>
        </div>

        <ExampleSavingsChart />
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="border-border/60 bg-muted/20 scroll-mt-20 border-t"
      >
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

          <div className="mt-12 text-center">
            <Link
              href="/analyze"
              className={cn(buttonVariants({ size: "lg" }), "gap-2")}
            >
              Analyze My AI Costs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
