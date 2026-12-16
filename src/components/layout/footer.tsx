import { APP_NAME, APP_TAGLINE } from "@/constants";

export function Footer() {
  return (
    <footer className="border-border/60 border-t py-6">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs sm:flex-row sm:px-6">
        <p>
          {APP_NAME} &mdash; {APP_TAGLINE}
        </p>
        <p>Next.js App Router · TypeScript Strict · Prisma · Gemini</p>
      </div>
    </footer>
  );
}
