import Link from "next/link";
import { Sparkles } from "lucide-react";
import { APP_NAME, APP_TAGLINE } from "@/constants";

export function Footer() {
  return (
    <footer className="border-border/60 bg-muted/20 border-t">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="bg-primary text-primary-foreground flex h-7 w-7 items-center justify-center rounded-md">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="font-semibold tracking-tight">{APP_NAME}</span>
            </Link>
            <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
              {APP_TAGLINE} for AI engineering teams. Model multi-step LLM
              workloads, prompt caching, and batching without guesswork.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Product</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/analyze"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Workload Analyzer
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Features
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Resources</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/#example-savings"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sample Breakdown
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-border/60 text-muted-foreground mt-10 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs sm:flex-row">
          <p>&copy; 2026 {APP_NAME}. All rights reserved.</p>
          <p>Built for transparent AI infrastructure economics.</p>
        </div>
      </div>
    </footer>
  );
}
