# TokenWise — LLM Cost Optimizer

TokenWise is a full-stack SaaS web application that helps AI engineering teams analyze LLM API workloads, uncover non-overlapping cost savings across six providers, and share sanitized optimization reports.

- **GitHub Repository:** https://github.com/krithi30011996/LLM-Cost-Optimizer
- **Live Deployment URL:** `[Pending Vercel deployment — see Deployment Instructions below]`
- **Demo Video Link:** `[Pending recording]`

---

## Target Users

- **AI / ML Engineering Leads, Staff Engineers, and Technical Founders** at Seed–Series B startups spending **\$1,500–\$35,000+/month** on LLM APIs who need defensible, non-double-counted cost optimization plans before committing engineering sprints.

---

## Screenshots

> `[Pending user capture after live deployment]`

1. **Landing Page (`/`):** Hero, How It Works, Features, Sample Savings Visualization, and FAQ.
2. **Workload Analyzer (`/analyze`):** Plain-English Gemini intake, review/confirmation badges, and multi-line workload editor.
3. **Optimization Results & Public Report (`/report/[reportId]`):** Sequential savings breakdown, Recharts spend comparison, and dynamic Open Graph social card.

---

## Key Features

- **Plain-English AI Intake:** Describe workloads in natural language; Gemini extracts structured lines on the server (`POST /api/ai/extract-workload`) with `inferredFields` and `uncertainFields` flags, never silently inventing missing token counts.
- **Deterministic 6-Step Cost Engine:** Calculates baseline spend, quality-gated model downgrades (top 3 options), provider-specific prompt caching, 24-hour batch discounts, routing optimization, and Meterline's assumed 20% committed capacity discount **sequentially** to prevent double-counting.
- **Verified Pricing Catalog:** Covers **OpenAI**, **Anthropic**, **Google Gemini**, **Mistral**, **DeepSeek**, and **Groq** (`PRICING_SOURCES.md`, `MODEL_TIERS.md`).
- **Honest Results:** Workloads with `< \$50/month` potential savings report as already optimized and suggest price-drop alerts; workloads `> \$1,000/month` highlight Meterline committed capacity.
- **Lead Capture & Resend Email:** Saves reports to PostgreSQL, deduplicates repeat submissions, and emails branded summaries via Resend without losing the report if email fails.
- **Shareable Public Reports & Dynamic OG Images:** Generates PII-stripped `/report/[reportId]` pages and `1200x630` PNG Open Graph cards.
- **Abuse Protection:** Shared PostgreSQL-backed IP rate limiting, body-size caps, and hard daily Gemini spending limits (`AI_DAILY_BUDGET_USD`).

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Recharts, Lucide Icons
- **Backend & Validation:** Next.js Route Handlers, Zod, deterministic TypeScript calculation services
- **Database:** PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-pg`)
- **AI & Email:** Google Gemini API (`@google/genai`), Resend
- **Testing & CI:** Vitest, React Testing Library, ESLint, Prettier, GitHub Actions

---

## Installation & Setup

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/krithi30011996/LLM-Cost-Optimizer.git
cd LLM-Cost-Optimizer
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` (for Next.js) and `.env` (for Prisma CLI):

```bash
cp .env.example .env.local
```

| Variable                   | Required        | Scope  | Description                                               |
| :------------------------- | :-------------- | :----- | :-------------------------------------------------------- |
| `DATABASE_URL`             | For persistence | Server | Neon PostgreSQL pooled connection string                  |
| `GEMINI_API_KEY`           | For AI intake   | Server | Google Gemini API key                                     |
| `GEMINI_MODEL`             | Optional        | Server | Defaults to `gemini-2.5-flash`                            |
| `AI_DAILY_BUDGET_USD`      | Optional        | Server | Hard daily UTC Gemini spend cap (default `1.00`)          |
| `AI_RATE_LIMIT_PER_MINUTE` | Optional        | Server | Per-IP limit on `/api/ai/extract-workload` (default `10`) |
| `LEAD_RATE_LIMIT_PER_15M`  | Optional        | Server | Per-IP limit on `/api/reports/save` (default `5`)         |
| `RESEND_API_KEY`           | For emails      | Server | Resend API key for transactional report emails            |
| `RESEND_FROM_EMAIL`        | For emails      | Server | Verified sender address                                   |
| `NEXT_PUBLIC_APP_URL`      | Yes             | Public | Canonical app URL (e.g. `http://localhost:3000`)          |

### 3. Database Setup (Neon PostgreSQL + Prisma)

```bash
npx prisma generate
npx prisma db push
```

---

## Running Client & Server

### Standard (Linux / macOS / CI)

```bash
npm run dev      # Development server on http://localhost:3000
npm run build    # Production build
npm run start    # Production server
```

### Windows (if Smart App Control blocks native `.node` SWC binaries)

```powershell
$env:NEXT_TEST_WASM_DIR = "$PWD\node_modules\@next\swc-wasm-nodejs"
npx next dev --webpack
```

---

## Running Tests & Quality Checks

```bash
npm run test          # Run all 49 Vitest unit & UI tests
npm run lint          # Run ESLint
npm run type-check    # Run TypeScript compiler (tsc --noEmit)
npm run format:check  # Verify Prettier formatting
```

See [TESTS.md](file:///c:/Users/KAVIPRIYA/OneDrive/Desktop/LLM%20Cost%20Optimizer/TESTS.md) for the complete test matrix.

---

## Deployment Instructions (Vercel & PostgreSQL)

### 1. PostgreSQL (Neon) Setup

1. Create a PostgreSQL project on **Neon** (or any managed PostgreSQL 15+ host).
2. Copy the **pooled** connection string (`?sslmode=require`) for runtime queries (`DATABASE_URL`).
3. Keep `DATABASE_URL` server-only; never prefix it with `NEXT_PUBLIC_`.

### 2. Production Database Setup

Without deleting or resetting existing data, generate the Prisma client and apply the schema to your production database:

```bash
# Generate Prisma Client (also runs automatically via package.json postinstall)
npx prisma generate

# Validate schema and push tables/indexes to production PostgreSQL
npx prisma validate
npx prisma db push
```

> If you adopt versioned SQL migrations later, use `npx prisma migrate deploy` in CI/CD instead of `prisma db push`.

### 3. Environment Variable Configuration (Vercel)

In **Vercel Project Settings → Environment Variables**, configure the variables listed in `.env.example`:

| Variable                   | Scope       | Required                  | Description                                                   |
| -------------------------- | ----------- | ------------------------- | ------------------------------------------------------------- |
| `DATABASE_URL`             | Server-only | Yes (for reports/rate DB) | Neon PostgreSQL pooled connection string                      |
| `GEMINI_API_KEY`           | Server-only | Yes (for AI intake)       | Google Gemini API key                                         |
| `GEMINI_MODEL`             | Server-only | No                        | Defaults to `gemini-2.5-flash`                                |
| `AI_DAILY_BUDGET_USD`      | Server-only | No                        | Daily Gemini spend cap in USD (default `1.00`)                |
| `AI_RATE_LIMIT_PER_MINUTE` | Server-only | No                        | Per-IP AI intake requests/minute (default `10`)               |
| `LEAD_RATE_LIMIT_PER_15M`  | Server-only | No                        | Per-IP lead submissions per 15 minutes (default `5`)          |
| `RESEND_API_KEY`           | Server-only | Yes (for email delivery)  | Resend API key                                                |
| `RESEND_FROM_EMAIL`        | Server-only | Yes (for email delivery)  | Verified sender, e.g. `TokenWise <noreply@yourdomain.com>`    |
| `NEXT_PUBLIC_APP_URL`      | Public      | Yes                       | Deployed canonical origin, e.g. `https://your-app.vercel.app` |

### 4. Vercel Deployment

1. Push your repository to GitHub (`main` triggers `.github/workflows/ci.yml`).
2. Import the repository at **vercel.com/new** (Framework Preset: **Next.js**).
3. Vercel automatically runs `npm install` (which triggers `postinstall: prisma generate`) followed by `npm run build` (`next build`).
4. Deploy and smoke-test `/`, `/analyze`, AI extraction, manual fallback, `/api/health`, `/api/optimize`, `/api/reports/save`, email delivery, `/report/[reportId]`, and `/report/[reportId]/opengraph-image`.

### 5. Troubleshooting

- **`PrismaClient` not found on Vercel:** Ensure `postinstall` (`prisma generate`) is present in `package.json` and `prisma7.config.ts` / `prisma/schema.prisma` are committed.
- **Database connection errors in serverless functions:** Use Neon's **pooled** connection string (`-pooler` hostname) with `?sslmode=require` so concurrent Vercel invocations do not exhaust connections.
- **Resend email fails while report saves:** Reports are intentionally persisted even if email delivery fails. Verify your sending domain in Resend and confirm `RESEND_FROM_EMAIL` matches a verified domain.
- **Open Graph / canonical URLs point to `localhost:3000`:** Set `NEXT_PUBLIC_APP_URL` to your production `https://` URL in Vercel and redeploy.
- **AI extraction disabled (`BUDGET_EXHAUSTED` or `429`):** Either the daily `AI_DAILY_BUDGET_USD` cap or per-IP `AI_RATE_LIMIT_PER_MINUTE` limit was reached; manual workload entry remains available.

---

## Five Important Engineering Trade-Offs

1. **Sequential Cost Pipeline vs. Additive Percentages:** Applying Model Downgrade -> Prompt Caching -> Batch -> Routing -> Committed Capacity sequentially on remaining spend avoids overstating savings, at the cost of making individual lever savings order-dependent.
2. **Explicit `null` + Human Confirmation vs. Silent AI Defaults:** Returning `null` for unstated token counts from Gemini adds a manual review step for users, but prevents hallucinated math from distorting financial reports.
3. **PostgreSQL Shared Rate-Limit/Budget Tables vs. Redis:** Using `RateLimitCounter` and `AiDailyBudget` in Neon PostgreSQL avoids introducing a separate Redis dependency while keeping serverless instances synchronized, trading sub-millisecond Redis latency for a single indexed SQL upsert.
4. **TypeScript Pricing Catalog + Prisma Schema Separation:** Storing verified rates in typed `src/lib/pricing/data.ts` alongside Prisma `ModelPricing` tables keeps unit tests fast and deterministic without requiring a live DB during CI, while requiring a code/DB sync when provider prices change.
5. **Preserving Saved Reports on Email Failure:** Decoupling `WorkloadReport` persistence from Resend delivery guarantees users never lose their report if an email provider errors or `RESEND_API_KEY` is unconfigured, at the cost of needing an `EmailDelivery` audit log for retries.
