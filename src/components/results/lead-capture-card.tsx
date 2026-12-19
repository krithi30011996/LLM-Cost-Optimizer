"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
} from "lucide-react";
import type { SaveReportResult } from "@/lib/reports/save-report";
import {
  LeadSchema,
  SPEND_BAND_OPTIONS,
  type SpendBand,
} from "@/lib/validations/lead";
import type { WorkloadLine } from "@/lib/validations/workload";
import type { ApiResponse } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LeadCaptureCardProps {
  lines: readonly WorkloadLine[];
}

export function LeadCaptureCard({ lines }: LeadCaptureCardProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<SpendBand | "">("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<SaveReportResult | null>(null);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const parsed = LeadSchema.safeParse({
      email,
      companyName,
      role,
      monthlySpendBand: monthlySpendBand || undefined,
    });

    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Please enter a valid email address."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/reports/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: parsed.data,
          lines,
        }),
      });

      const payload = (await response.json()) as ApiResponse<SaveReportResult>;
      if (!response.ok || !payload.data) {
        setError(
          payload.error?.message ??
            "Could not save your report right now. Please try again."
        );
        return;
      }

      setSavedResult(payload.data);
    } catch {
      setError("Network error while saving your report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (savedResult) {
    return (
      <Card className="border-emerald-500/30 bg-emerald-500/5 shadow-xs">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <CardTitle className="text-lg">
              {savedResult.duplicate
                ? "Report Already Saved"
                : "Report Saved Successfully"}
            </CardTitle>
          </div>
          <CardDescription>
            {savedResult.emailStatus === "sent"
              ? "We sent a copy of this cost optimization report to your email."
              : savedResult.emailStatus === "skipped"
                ? "This exact report was already saved for your email."
                : "Your report is saved, though email delivery could not be completed right now."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Link
            href={`/report/${savedResult.shareId}`}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            Open Saved Report
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Link>
          <span className="text-muted-foreground font-mono text-xs">
            ID: {savedResult.shareId}
          </span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 shadow-xs">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Mail className="text-primary h-4 w-4" aria-hidden="true" />
          <CardTitle className="text-lg">
            Save &amp; Email This Optimization Report
          </CardTitle>
        </div>
        <CardDescription>
          Get a shareable link and a summary of your monthly and annual savings
          sent straight to your inbox—no account required.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lead-email">
                Work email <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@company.com"
                aria-invalid={Boolean(error)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-company">Company name (optional)</Label>
              <Input
                id="lead-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-role">Role (optional)</Label>
              <Input
                id="lead-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="VP Engineering / ML Lead"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-spend-band">
                Monthly LLM spend band (optional)
              </Label>
              <Select
                value={monthlySpendBand}
                onValueChange={(val) =>
                  setMonthlySpendBand((val as SpendBand) ?? "")
                }
              >
                <SelectTrigger id="lead-spend-band">
                  <SelectValue placeholder="Select spend range" />
                </SelectTrigger>
                <SelectContent>
                  {SPEND_BAND_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Saving Report...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Save &amp; Email Report
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
