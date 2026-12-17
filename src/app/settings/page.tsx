"use client";

import { useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const WORKLOAD_STORAGE_KEY = "tokenwise:workload-form:v1";

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);

  const handleClearWorkspace = () => {
    try {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
      setCleared(true);
      setTimeout(() => setCleared(false), 3000);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Manage your browser preferences and local workload storage.
        </p>
      </div>

      <Card className="border-border/70">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base">Appearance</CardTitle>
            <CardDescription>
              Toggle between dark and light interface themes.
            </CardDescription>
          </div>
          <ThemeToggle />
        </CardHeader>
      </Card>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle className="text-base">Local Workload Storage</CardTitle>
          <CardDescription>
            TokenWise auto-saves your draft workload lines in browser
            localStorage so edits survive refreshes.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearWorkspace}
            className="gap-1.5"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear Saved Draft Workloads
          </Button>

          {cleared && (
            <span
              role="status"
              className="text-primary inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Local draft workloads cleared.
            </span>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/70">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Server Guardrails</CardTitle>
            <Badge variant="secondary">Server-Enforced</Badge>
          </div>
          <CardDescription>
            Rate limits, body-size caps, and daily Gemini spending limits are
            enforced strictly on the server via environment configuration.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
