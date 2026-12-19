"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Sparkles, Wand2 } from "lucide-react";
import {
  AI_INTAKE_MAX_CHARS,
  AI_INTAKE_MIN_CHARS,
  type AiExtractionResponse,
} from "@/lib/validations/ai-intake";
import type { ApiResponse } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const EXAMPLE_PROMPTS = [
  {
    id: "support-batch",
    label: "Support Bot + Nightly Job",
    text: "We run a customer support chatbot using GPT-4-class models. We process around 40,000 conversations monthly. Each request has approximately 3,000 input tokens and 500 output tokens. We also run a nightly ticket classification job handling 200,000 tickets.",
  },
  {
    id: "rag-qa",
    label: "Enterprise RAG / Q&A",
    text: "We operate an internal knowledge Q&A assistant on Claude Sonnet handling 85,000 queries per month. Average input is 6,000 tokens (including a 4,000-token shared policy prefix) and average output is 450 tokens.",
  },
  {
    id: "code-gen",
    label: "Code Review Pipeline",
    text: "Our CI pipeline runs automated PR code reviews using Gemini 2.5 Pro for 25,000 PRs monthly with 8,000 input tokens and 1,200 output tokens. All reviews can tolerate async batch processing within 24 hours.",
  },
] as const;

interface AiIntakePanelProps {
  onExtracted: (result: AiExtractionResponse) => void;
}

export function AiIntakePanel({ onExtracted }: AiIntakePanelProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isBudgetExhausted, setIsBudgetExhausted] = useState(false);

  const trimmedLength = description.trim().length;

  const handleAnalyze = async () => {
    if (isLoading || isBudgetExhausted) return;
    setError(null);

    if (trimmedLength < AI_INTAKE_MIN_CHARS) {
      setError(
        `Please enter at least ${AI_INTAKE_MIN_CHARS} characters describing your AI workload.`
      );
      return;
    }

    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35_000);
    try {
      const response = await fetch("/api/ai/extract-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
        signal: controller.signal,
      });

      const payload =
        (await response.json()) as ApiResponse<AiExtractionResponse>;

      if (!response.ok || !payload.data) {
        if (payload.error?.code === "BUDGET_EXHAUSTED") {
          setIsBudgetExhausted(true);
        }
        setError(
          payload.error?.message ??
            "Could not extract workloads. You can continue using the manual workload form below."
        );
        return;
      }

      onExtracted(payload.data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "AI extraction timed out. Please retry or use the manual workload form below."
        );
      } else {
        setError(
          "Network error while contacting the AI extraction service. You can continue using the manual workload form below."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-primary/25 bg-card rounded-xl shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="bg-primary/10 text-primary border-primary/20 flex h-8 w-8 items-center justify-center rounded-md border">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg">
                Describe with AI
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Paste a plain-English summary of your AI features and traffic.
                Extracted fields require your confirmation before calculation.
              </CardDescription>
            </div>
          </div>
          <Badge
            variant="secondary"
            className="border-border/60 rounded-md border font-normal"
          >
            Powered by Gemini
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="ai-workload-description">
              Workload description
            </Label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground text-[11px]">
                Examples:
              </span>
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setDescription(ex.text);
                    setError(null);
                  }}
                  className="border-border/70 bg-muted/40 hover:border-primary/40 hover:text-primary rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="ai-workload-description"
            rows={4}
            maxLength={AI_INTAKE_MAX_CHARS}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
            placeholder={EXAMPLE_PROMPTS[0].text}
            aria-invalid={Boolean(error)}
            className="border-input bg-background/70 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-[112px] w-full rounded-lg border px-3.5 py-2.5 text-sm shadow-xs transition-colors focus-visible:ring-[3px] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />

          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span>
              Missing token counts will be flagged for your confirmation rather
              than guessed.
            </span>
            <span className="font-mono">
              {description.length.toLocaleString()} /{" "}
              {AI_INTAKE_MAX_CHARS.toLocaleString()}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p>{error}</p>
              <p className="text-xs opacity-90">
                Manual fallback is always available in the workload editor
                below.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={isLoading || isBudgetExhausted}
            className="gap-2 rounded-lg"
          >
            {isBudgetExhausted ? (
              <>Daily AI Budget Reached</>
            ) : isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting Workloads...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Analyze My Workload
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
