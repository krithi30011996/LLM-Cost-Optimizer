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

const EXAMPLE_DESCRIPTION =
  "We run a customer support chatbot using GPT-4-class models. We process around 40,000 conversations monthly. Each request has approximately 3,000 input tokens and 500 output tokens. We also run a nightly ticket classification job handling 200,000 tickets.";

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
    if (isBudgetExhausted) return;
    setError(null);

    if (trimmedLength < AI_INTAKE_MIN_CHARS) {
      setError(
        `Please enter at least ${AI_INTAKE_MIN_CHARS} characters describing your AI workload.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/ai/extract-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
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
    } catch {
      setError(
        "Network error while contacting the AI extraction service. You can continue using the manual workload form below."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-primary/20 from-primary/[0.03] bg-gradient-to-b to-transparent shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex h-7 w-7 items-center justify-center rounded-md">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <CardTitle className="text-base sm:text-lg">
              Describe Your Workload in Plain English
            </CardTitle>
          </div>
          <Badge variant="secondary" className="font-normal">
            Powered by Gemini
          </Badge>
        </div>
        <CardDescription>
          Paste a rough description of your AI features, traffic, and models.
          TokenWise will extract structured workload lines for your review and
          confirmation.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="ai-workload-description">
              Workload description
            </Label>
            <button
              type="button"
              onClick={() => {
                setDescription(EXAMPLE_DESCRIPTION);
                setError(null);
              }}
              className="text-primary text-xs font-medium hover:underline"
            >
              Use example
            </button>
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
            placeholder={EXAMPLE_DESCRIPTION}
            aria-invalid={Boolean(error)}
            className="border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-[104px] w-full rounded-md border px-3 py-2 text-sm shadow-xs transition-colors focus-visible:ring-[3px] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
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
            className="gap-2"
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
