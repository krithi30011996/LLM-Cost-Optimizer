"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ChevronRight,
  Cpu,
  FileBarChart2,
  HelpCircle,
  Home,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { APP_NAME } from "@/constants";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/analyze", label: "Analyze Workloads", icon: Activity },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/pricing", label: "Pricing Intelligence", icon: Cpu },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function getPageMeta(pathname: string): { title: string; breadcrumb: string } {
  if (pathname.startsWith("/analyze")) {
    return { title: "Workload Analyzer", breadcrumb: "Analyze Workloads" };
  }
  if (pathname.startsWith("/reports")) {
    return { title: "Saved Reports", breadcrumb: "Reports" };
  }
  if (pathname.startsWith("/report/")) {
    return { title: "Optimization Report", breadcrumb: "Public Report" };
  }
  if (pathname.startsWith("/pricing")) {
    return {
      title: "Pricing Intelligence",
      breadcrumb: "Pricing Intelligence",
    };
  }
  if (pathname.startsWith("/settings")) {
    return { title: "Workspace Settings", breadcrumb: "Settings" };
  }
  return { title: "Overview", breadcrumb: "Overview" };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { title, breadcrumb } = getPageMeta(pathname);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/reports" && pathname.startsWith("/report/")) return true;
    return pathname.startsWith(href);
  };

  return (
    <div className="bg-background text-foreground flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={cn(
          "border-sidebar-border bg-sidebar hidden shrink-0 flex-col border-r transition-all duration-200 md:flex print:hidden",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div className="border-sidebar-border flex h-16 items-center justify-between border-b px-3.5">
          <Link
            href="/"
            className="focus-visible:ring-ring flex items-center gap-2.5 overflow-hidden rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            <div className="bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            {!collapsed && (
              <span className="truncate text-base font-semibold tracking-tight">
                {APP_NAME}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent rounded-md p-1.5 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground border-border/60 border"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", active && "text-primary")}
                  aria-hidden="true"
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-sidebar-border border-t p-3">
            <div className="bg-background/60 border-border/60 rounded-lg border p-3 text-xs">
              <p className="font-medium">Deterministic Engine</p>
              <p className="text-muted-foreground mt-0.5 leading-relaxed">
                Verified pricing across 6 LLM providers with zero LLM math.
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="bg-sidebar border-sidebar-border relative z-10 flex w-64 flex-col border-r">
            <div className="border-sidebar-border flex h-16 items-center justify-between border-b px-4">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-lg">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-semibold tracking-tight">{APP_NAME}</span>
              </Link>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setMobileOpen(false)}
                className="text-muted-foreground hover:text-foreground rounded-md p-1.5"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground border-border/60 border"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4", active && "text-primary")}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border/60 bg-background/80 sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 backdrop-blur-md sm:px-6 print:hidden">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace menu"
              className="text-muted-foreground hover:text-foreground border-border/60 shrink-0 rounded-md border p-1.5 md:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              <nav
                aria-label="Breadcrumb"
                className="text-muted-foreground flex items-center gap-1 truncate text-xs"
              >
                <Link href="/" className="hover:text-foreground shrink-0">
                  {APP_NAME}
                </Link>
                <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="text-foreground truncate font-medium">
                  {breadcrumb}
                </span>
              </nav>
              <p className="truncate text-sm font-semibold sm:text-base">
                {title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger
                type="button"
                aria-label="How TokenWise calculates savings"
                className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs text-xs leading-relaxed">
                All cost math runs sequentially on the server (Model Downgrade
                &rarr; Prompt Caching &rarr; 24h Batch &rarr; Routing &rarr;
                Committed Capacity) to prevent double-counting.
              </TooltipContent>
            </Tooltip>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
