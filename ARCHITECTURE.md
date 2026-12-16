# TokenWise — System Architecture

## 1. System Architecture

TokenWise is built as a modular, full-stack **Next.js (App Router)** application deployed on **Vercel**, backed by **Neon Serverless PostgreSQL** via **Prisma ORM**, with **Google Gemini** for unstructured-to-structured workload extraction and **Resend** for transactional email delivery.

```text
+-------------------------------------------------------------------+
|                        Client (Browser)                           |
|  Next.js React UI  |  Tailwind CSS + shadcn/ui  |  Recharts       |
+---------------------------------+---------------------------------+
                                  | HTTPS (JSON / Server Actions)
                                  v
+-------------------------------------------------------------------+
|                 Next.js Server (Vercel Serverless)                |
|  App Router Pages  |  API Route Handlers (/api/*)                 |
|  Zod Validation    |  Deterministic Cost Engine (lib/calculations)|
+--------+------------------------+------------------------+--------+
         |                        |                        |
         v                        v                        v
+------------------+   +--------------------+   +-------------------+
|  Google Gemini   |   |  Neon PostgreSQL   |   |      Resend       |
|  (@google/genai) |   |  (Prisma ORM)      |   |  (Email Reports)  |
+------------------+   +--------------------+   +-------------------+
```

### Architectural Separation of Concerns

- **Presentation Layer (`src/app`, `src/components`)**: Handles layout, user input, interactive state, and Recharts visualizations. Contains zero secrets and zero direct database or third-party AI SDK calls.
- **Validation & API Layer (`src/app/api`, `src/lib/validations`)**: Validates all incoming payloads with Zod before executing business logic.
- **Domain Engine (`src/lib/pricing`, `src/lib/calculations`)**: Pure, deterministic TypeScript functions for token math, caching impact, and multi-model cost comparisons—easily unit-tested with Vitest.
- **Integration Layer (`src/lib/ai`, `src/lib/db.ts`, `src/lib/env.ts`)**: Encapsulates external I/O (Gemini, Neon/Prisma, Resend) behind server-only modules.

---

## 2. Technology Choices and Justifications

| Technology                     | Justification                                                                                                                                    |
| :----------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Next.js (App Router)**       | Unified full-stack framework with SSR/RSC, API routes, and first-class Vercel deployment.                                                        |
| **TypeScript (Strict Mode)**   | Catches type mismatches at compile time (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`), critical for financial/token calculations. |
| **Tailwind CSS + shadcn/ui**   | Rapid, accessible, composable UI primitives owned directly in `src/components/ui` without heavy runtime overhead.                                |
| **Recharts**                   | Declarative React charting library suited for responsive cost-comparison bar/area/pie charts.                                                    |
| **Zod**                        | Single source of truth for runtime request validation, AI structured output verification, and inferred TypeScript types.                         |
| **PostgreSQL (Neon) + Prisma** | Serverless Postgres scales cleanly with Vercel functions and supports connection pooling; Prisma provides type-safe queries and migrations.      |
| **Google Gemini API**          | Fast, cost-effective structured JSON extraction from natural-language workload descriptions.                                                     |
| **Resend**                     | Developer-friendly transactional email API with high deliverability for sending cost optimization reports.                                       |
| **Vitest**                     | Fast, ESM-native test runner ideal for testing pure pricing/calculation engines and API route handlers.                                          |

---

## 3. Frontend / Backend Communication

- **Client-to-Server**: The frontend communicates with Next.js Route Handlers (`src/app/api/*`) over HTTPS using JSON payloads.
- **Contract Enforcement**: Shared Zod schemas in `src/lib/validations/` validate request bodies on the server and can be reused for client-side form validation.
- **Standardized Responses**: API routes return typed `ApiResponse<T>` envelopes (`{ data }` on success, `{ error: { code, message } }` with appropriate HTTP status codes on failure).
- **Server Rendering**: Initial page shells and read-heavy report views can leverage React Server Components to fetch directly via Prisma without exposing extra public endpoints.

---

## 4. Database Architecture

- **Provider**: Neon Serverless PostgreSQL, accessed via Prisma ORM (`prisma/schema.prisma`, `prisma7.config.ts`).
- **Connection Management**: `src/lib/db.ts` exports a singleton `PrismaClient` attached to `globalThis` in non-production environments to prevent connection exhaustion during HMR.
- **Planned Core Entities (Phase 2)**:
  - `WorkloadReport`: Stores submitted workload parameters, extracted/normalized token volumes, selected/recommended models, and computed cost summaries.
  - `ModelPricing` (or versioned pricing snapshot): Tracks provider, model ID, input/output/cached token rates per 1M tokens, and effective timestamps for historical accuracy.
  - `EmailDeliveryLog` (optional/audit): Tracks report email dispatches via Resend.
- **Indexing Strategy**: Index `createdAt` for recent report queries, and `shareId` / `slug` (unique) if shareable report URLs are supported.

---

## 5. AI Integration Strategy

- **Server-Only Execution**: All Gemini API calls live exclusively in `src/lib/ai/` and are invoked from server-side API routes.
- **Structured Output + Deterministic Math**:
  - Gemini is used **only** for what LLMs excel at: extracting structured workload parameters (e.g., daily requests, average input/output tokens, use-case category, latency sensitivity) from unstructured user descriptions.
  - **All cost arithmetic** is performed deterministically in TypeScript (`src/lib/calculations/`)—never by the LLM—preventing hallucinated math.
- **Validation & Fallback**: Gemini responses are parsed and validated against a strict Zod schema. Invalid or incomplete extractions trigger a controlled error response or fallback defaults with clear user feedback.

---

## 6. Security Considerations

- **Secret Isolation**:
  - `GEMINI_API_KEY`, `RESEND_API_KEY`, and `DATABASE_URL` are never prefixed with `NEXT_PUBLIC_`.
  - `src/lib/env.ts` explicitly throws if imported in a browser context (`typeof window !== "undefined"`).
- **Input Validation & Sanitization**: Every API route validates input types, bounds (e.g., max prompt length, non-negative token counts), and email formats via Zod.
- **Prompt Injection Mitigation**: User workload descriptions are passed as delimited user data with strict system instructions and schema-constrained JSON output; no tool execution or code eval is exposed to the model.
- **Rate Limiting & Abuse Prevention**: Public endpoints (AI extraction, email sending) should be protected with IP/session rate limiting (e.g., Upstash Redis or Vercel Edge middleware) before production launch.
- **Database Safety**: Prisma parameterized queries prevent SQL injection; `.env` files are gitignored.

---

## 7. Scalability Considerations (10,000 Reports / Day)

At **10,000 reports/day** (~0.12 reports/sec average, ~1–3 reports/sec peak):

1. **Compute (Vercel Serverless)**:
   - Stateless Next.js Route Handlers scale horizontally out of the box.
   - Deterministic cost calculations execute in <1 ms in memory.
2. **Database (Neon PostgreSQL)**:
   - Use Neon's **pooled connection string** (`-pooler` endpoint) in `DATABASE_URL` to handle concurrent serverless invocations without exhausting Postgres `max_connections`.
   - Keep report payloads compact; 10k rows/day (~300k rows/month) is well within standard PostgreSQL capacity with proper B-tree indexes.
3. **AI API Throughput & Cost Control**:
   - Use a fast, low-cost Gemini Flash-tier model for extraction.
   - Cache identical or normalized workload extraction requests (e.g., hash of prompt text) to avoid redundant Gemini calls.
   - Enforce strict token/character limits on user input and `maxOutputTokens` on Gemini requests.
4. **Email Delivery (Resend)**:
   - Dispatch emails asynchronously or return report results immediately to the UI while sending email in a non-blocking step so UI latency stays low.
5. **Observability**:
   - Track API latency, Gemini error/timeout rates, and database query times via structured logging and Vercel Analytics.

---

## 8. Deterministic Cost Optimization Engine (Phase 5)

All cost arithmetic, model recommendations, and savings calculations are executed deterministically in TypeScript (`src/lib/calculations/`)—never by an LLM.

### Sequential Optimization Pipeline (Anti-Double-Counting)

Each workload line is processed through six strict sequential steps, where each lever operates **only** on the remaining applicable cost from the prior step:

1. **Baseline Monthly Cost (`costCalculationService.ts`)**: Computes exact monthly input/output tokens and unrounded USD spend from `MODEL_PRICING_CATALOG`.
2. **Model Downgrade (`modelRecommendationService.ts`)**: Filters `MODEL_PRICING_CATALOG` by `qualityRequirement` (`frontier` -> `flagship` only; `good_enough` -> `flagship`/`mid-tier`; `cheapest` -> all tiers except `economy` for `agentic_multistep`), context window, and lower cost; selects the top 3 eligible options.
3. **Prompt Caching (`cachingOptimizationService.ts`)**: Applies provider-specific cache read discounts and write surcharges (where supported) on the selected model, enforcing provider minimum prefix token thresholds (e.g., 1,024 tokens for OpenAI/Anthropic/Mistral, 2,048 for Gemini, 64 for DeepSeek; unsupported on Groq).
4. **24-Hour Batch Processing (`batchOptimizationService.ts`)**: Applies provider-specific Batch API discounts strictly to the `batchablePct` share of remaining post-caching cost, leaving `realtimeRemainingCostUsd` untouched.
5. **Routing Optimization (`routingOptimizationService.ts`)**: Routes a configurable share (default `40%` simple / `60%` complex) of **only** `realtimeRemainingCostUsd` (non-batchable traffic) to an eligible smaller model—preventing overlap with batch savings. Skipped for `"Must stay frontier"`.
6. **Committed Capacity (`committedCapacityService.ts`)**: Applies Meterline's assumed flat `20%` discount to the remaining eligible spend.

### Key Assumptions & Precision Strategy

- **Monetary Precision:** Intermediate calculations use unrounded IEEE-754 floating-point numbers (`USD`), rounding to 2 decimal places (`roundUsd`) only at final report aggregation.
- **Meterline 20% Discount:** Explicitly disclosed in `OptimizationReport.assumptions` as an assignment assumption, not a verified provider rate.
- **Honest Results Threshold:** Workloads with `< $50/month` total potential savings are flagged as `already_optimized` and recommend price-drop alerts instead of forced downgrades. Workloads exceeding `$1,000/month` in savings highlight Meterline's committed capacity offering.

---

## 9. Lead Capture, Report Storage & Abuse Protection (Phase 6)

### Persistence & Email Delivery

- **Schema (`prisma/schema.prisma`)**: `WorkloadReport` (with unique `shareId`, `inputHash`, server-computed costs, and `optimizationBreakdown` JSON snapshot), `WorkloadLine`, `Lead`, and `EmailDelivery`.
- **Server-Side Recalculation**: `POST /api/reports/save` never accepts client-computed costs or savings; it re-runs `runOptimizationEngine(lines)` on the server before persisting.
- **Duplicate Handling**: A SHA-256 `inputHash` of `(email, canonicalLines)` deduplicates repeated submissions, returning the existing `shareId` without spamming emails.
- **Resilient Resend Delivery (`src/lib/email/send-report-email.ts`)**: Sends a branded HTML/text report summary with a link to `/reports/[shareId]`. Email failures are logged in `EmailDelivery` (`status: "failed"`) without rolling back the saved report.

### Rate Limits, Body Caps & Daily AI Budget

- **Shared Serverless Store**: `RateLimitCounter` and `AiDailyBudget` tables in PostgreSQL provide shared rate-limit and budget enforcement across Vercel serverless instances (with automatic in-memory fallback when `DATABASE_URL` is unset).
- **Configured Limits**:
  - **AI Extraction (`/api/ai/extract-workload`)**: `AI_RATE_LIMIT_PER_MINUTE` (default `10` requests/min per IP), `32 KB` max body size, `15s` timeout, and `AI_DAILY_BUDGET_USD` (default `$1.00`/UTC day).
  - **Lead & Report Submission (`/api/reports/save`)**: `LEAD_RATE_LIMIT_PER_15M` (default `5` submissions per 15 minutes per IP) and `64 KB` max body size.
  - **Optimization (`/api/optimize`)**: `64 KB` max body size and strict Zod validation.
- **Budget Exhaustion Behavior**: Once `AiDailyBudget.spentUsd` reaches `AI_DAILY_BUDGET_USD`, `/api/ai/extract-workload` returns `429 BUDGET_EXHAUSTED`, the UI disables further AI extraction requests with a clear notice, and the manual workload form remains fully functional.

---

## 10. Public Report Sharing & Dynamic Open Graph Images (Phase 7)

- **Canonical Public Route (`/report/[reportId]`)**: Read-only server-rendered report page backed by `getPublicReport()` in `src/lib/reports/get-public-report.ts`. Legacy `/reports/[shareId]` links redirect cleanly to `/report/[reportId]`.
- **Strict Public/Private Separation**: `getPublicReport()` validates the report ID format (`^[a-zA-Z0-9_-]{6,64}$`), returns `404` for invalid/missing IDs, and explicitly omits `Lead` PII (`email`, `companyName`, `role`, `monthlySpendBand`), `EmailDelivery`, `inputHash`, and internal primary keys.
- **Dynamic Open Graph Image (`src/app/report/[reportId]/opengraph-image.tsx`)**: Generates a `1200x630` PNG card via Next.js `ImageResponse` displaying TokenWise branding, projected monthly/annual savings, and current vs. optimized monthly spend (returning `404` if the report does not exist—never synthetic data).
- **Social Metadata & Sharing**: `generateMetadata` configures Open Graph (`article`), Twitter/X `summary_large_image` cards, and canonical URLs. `ShareReportBar` provides one-click **Copy Report Link** and native `navigator.share` support.
