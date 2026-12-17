# TokenWise — Build Log

## Day 1 — 2026-12-16

**Hours worked:** 8

**Shipped today:**

- Bootstrapped the Next.js 16 (App Router, TypeScript strict mode, Tailwind CSS v4, shadcn/ui) project structure, ESLint, Prettier, Vitest, and Prisma 7 PostgreSQL setup (`0098b1f`).
- Built the landing page (`/`) and multi-line Workload Analyzer (`/analyze`) with Zod validation, centralized 6-provider model catalog, tooltips, and `localStorage` persistence.
- Researched and verified official per-1M-token pricing across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (`PRICING_SOURCES.md`, `MODEL_TIERS.md`).
- Implemented server-side Gemini workload extraction (`/api/ai/extract-workload`) with IP rate limiting, daily USD budget caps, and human-in-the-loop confirmation (`PROMPTS.md`).
- Built the 6-step deterministic Cost Optimization Engine (`src/lib/calculations/`) preventing double-counting across model downgrade, caching, batching, routing, and Meterline's 20% committed capacity assumption.
- Added PostgreSQL persistence (`WorkloadReport`, `WorkloadLine`, `Lead`, `EmailDelivery`, `RateLimitCounter`, `AiDailyBudget`), Resend email delivery, `/report/[reportId]` public pages, dynamic `ImageResponse` Open Graph cards, `.github/workflows/ci.yml`, and `TESTS.md` (49 passing tests).

**Learned:**

- Windows Smart App Control blocks native `.node` SWC binaries (`@next/swc-win32-x64-msvc`), requiring `@next/swc-wasm-nodejs` via `NEXT_TEST_WASM_DIR` and `--webpack` locally.
- `create-next-app` only configured Tailwind for Turbopack, so `--webpack` needed `@tailwindcss/postcss` and `postcss.config.mjs`.
- Next.js 16 `cacheComponents: true` requires `<Suspense>` boundaries around `usePathname()` and dynamic `params` access.

**Stuck on:**

- Initial unstyled local render until diagnosing the missing `postcss.config.mjs`, and resolving `@google/genai` `Gaxios` bundling via `serverExternalPackages`.

**Tomorrow:**

- Complete strategic/GTM/metrics/retrospective documentation, update `README.md`, run final verification, and prepare Vercel deployment.

---

## Day 2 — 2026-12-17

**Hours worked:** 2

**Shipped today:**

- Audited Git commit history and authored remaining submission documentation (`BUILD_LOG.md`, `RETRO.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md` interview template, `LANDING_COPY.md`, `METRICS.md`).
- Updated `README.md` with five engineering trade-offs, full setup/deployment instructions, and honest pending placeholders for screenshots, demo video, and live Vercel URL.
- Re-verified `lint`, `type-check`, `test` (49/49), and production build.

**Learned:**

- Separating verified pricing/engineering facts from unverified business assumptions (`UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`) keeps strategic docs credible and audit-ready.

**Stuck on:**

- Live Vercel deployment, Neon production database push, real customer interviews, and screen-recorded demo/screenshots still require interactive user credentials and outreach.

**Tomorrow:**

- Conduct 3 real customer interviews, deploy to Vercel with Neon/Gemini/Resend env vars, capture screenshots/demo video, and verify live production URLs.

---

## Day 3 — 2026-12-18

**Hours worked:** 0

**Shipped today:** Pending (upcoming assignment day; no work logged yet).

**Learned:** N/A

**Stuck on:** N/A

**Tomorrow:** Continue customer conversations and production deployment verification.

---

## Day 4 — 2026-12-19

**Hours worked:** 0

**Shipped today:** Pending (upcoming assignment day; no work logged yet).

**Learned:** N/A

**Stuck on:** N/A

**Tomorrow:** Continue customer conversations and Git commit cadence.

---

## Day 5 — 2026-12-20

**Hours worked:** 0

**Shipped today:** Pending (upcoming assignment day; no work logged yet).

**Learned:** N/A

**Stuck on:** N/A

**Tomorrow:** Finalize interview notes and production smoke tests.

---

## Day 6 — 2026-12-21

**Hours worked:** 0

**Shipped today:** Pending (upcoming assignment day; no work logged yet).

**Learned:** N/A

**Stuck on:** N/A

**Tomorrow:** Final submission review.
