import Link from "next/link";
import { Sparkles } from "lucide-react";
import { APP_NAME, APP_TAGLINE } from "@/constants";
import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="border-border/60 bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-lg">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight">
              {APP_NAME}
            </span>
            <span className="text-muted-foreground hidden text-xs sm:inline">
              {APP_TAGLINE}
            </span>
          </div>
        </Link>
        <Badge variant="secondary">Phase 1 · Architecture Ready</Badge>
      </div>
    </header>
  );
}
