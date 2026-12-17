import Link from "next/link";
import { APP_NAME, APP_TAGLINE } from "@/constants";
import { BrandLogo } from "@/components/layout/brand-logo";

export function Footer() {
  return (
    <footer className="border-border/60 bg-muted/20 border-t print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2">
              <BrandLogo size="sm" />
              <span className="font-semibold tracking-tight">{APP_NAME}</span>
            </Link>
            <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
              {APP_TAGLINE} for AI engineering teams. Model multi-step LLM
              workloads, prompt caching, and batching without double-counting.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Workspace</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/analyze"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Analyze Workloads
                </Link>
              </li>
              <li>
                <Link
                  href="/reports"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Saved Reports
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Pricing Intelligence
                </Link>
              </li>
              <li>
                <Link
                  href="/settings"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Settings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Overview</h3>
            <ul className="mt-3 space-y-2 text-sm">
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
                  Capabilities
                </Link>
              </li>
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
          <p>Deterministic LLM cost intelligence.</p>
        </div>
      </div>
    </footer>
  );
}
