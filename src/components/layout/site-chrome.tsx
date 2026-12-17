"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

const WORKSPACE_PREFIXES = [
  "/analyze",
  "/reports",
  "/report/",
  "/pricing",
  "/settings",
];

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspaceRoute = WORKSPACE_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isWorkspaceRoute) {
    return <AppShell>{children}</AppShell>;
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
