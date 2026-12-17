"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, Sparkles, X } from "lucide-react";
import { APP_NAME } from "@/constants";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#features", label: "Capabilities" },
  { href: "/pricing", label: "Pricing Catalog" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="border-border/60 bg-background/80 supports-[backdrop-filter]:bg-background/65 sticky top-0 z-40 w-full border-b backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="focus-visible:ring-ring flex items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:outline-none"
        >
          <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-lg shadow-xs">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            {APP_NAME}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Link
            href="/reports"
            className="text-muted-foreground hover:text-foreground px-2.5 py-1.5 text-sm font-medium transition-colors"
          >
            Reports
          </Link>
          <Link
            href="/analyze"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5 shadow-xs")}
          >
            Optimize My AI Costs
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground hover:border-border inline-flex h-9 w-9 items-center justify-center rounded-md border border-transparent"
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-border/60 bg-background border-t px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-muted-foreground hover:text-foreground py-1 text-sm font-medium"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/reports"
              onClick={() => setMobileOpen(false)}
              className="text-muted-foreground hover:text-foreground py-1 text-sm font-medium"
            >
              Saved Reports
            </Link>
            <Link
              href="/analyze"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({ size: "sm" }),
                "mt-2 w-full gap-1.5"
              )}
            >
              Optimize My AI Costs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
