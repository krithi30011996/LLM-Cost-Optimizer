# TokenWise — LLM Cost Optimizer

**Deterministic LLM cost intelligence for AI engineering teams.** Model multi-workload API traffic across six providers, quantify non-overlapping savings without double-counting, and share PII-stripped optimization reports.

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.10-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Vitest](https://img.shields.io/badge/Vitest-49%20Passing-6E9F18?style=flat-square&logo=vitest)](https://vitest.dev/)

- **Repository:** [https://github.com/krithi30011996/LLM-Cost-Optimizer](https://github.com/krithi30011996/LLM-Cost-Optimizer)
- **Live Demo:** [https://llm-cost-optimizer-gktc.vercel.app/](https://llm-cost-optimizer-gktc.vercel.app/)

---

## Overview

Engineering teams running production LLM features frequently overpay due to single-model defaults, uncached repeated system prompts, synchronous execution of latency-tolerant jobs, and rough spreadsheet estimates that double-count overlapping discounts.

**TokenWise** solves this by separating AI-assisted intake from deterministic financial math:

1. **Structured Workload Capture:** Teams can describe their AI workloads in plain English (extracted via Google Gemini with explicit uncertainty flags) or configure each workload line manually.
2. **Human Confirmation Gate:** Extracted values—especially missing token counts or inferred parameters—must be reviewed and confirmed by the user before any cost calculation runs.
3. **Sequential Optimization Engine:** A deterministic TypeScript engine evaluates six cost levers sequentially on the remaining eligible spend, eliminating double-counting while comparing verified pricing across **OpenAI**, **Anthropic**, **Google Gemini**, **Mistral**, **DeepSeek**, and **Groq** (hosted open-weight models).

---

## Key Features

- **Manual Multi-Line Workload Configuration:** Collects provider, model, monthly request volume, average input/output tokens, task type (`Chat`, `Classification/Extraction`, `Summarization`, `Code Generation`, `RAG/Q&A`, `Agentic/Multi-Step`), quality floor (`Must stay frontier`, `Good enough is fine`, `Cheapest that works`), repeated input prefix percentage, and 24-hour batch-eligible percentage, persisted automatically in `localStorage`.
- **AI-Powered Natural-Language Extraction:** Converts plain-English workload descriptions into structured JSON via a server-side Gemini route (`POST /api/ai/extract-workload`), marking `inferredFields` and `uncertainFields` without silently inventing missing token counts.
- **Explicit Workload Confirmation:** Prevents unvalidated or unconfirmed AI-extracted workloads from reaching the optimization engine, with full manual editing and fallback support.
- **Multi-Provider Model Comparison:** Evaluates models from a centralized, verified pricing catalog ([PRICING_SOURCES.md](./PRICING_SOURCES.md), [MODEL_TIERS.md](./MODEL_TIERS.md)) and surfaces the top three quality-eligible alternatives with trade-offs and reasons.
- **Sequential Cost Optimization Engine:** Applies Model Downgrade, Prompt Caching, 24-Hour Batch Processing, Intelligent Routing, and Meterline's assumed 20% Committed Capacity discount in strict order on remaining spend. Workloads with under `$50/month` potential savings are honestly flagged as already optimized.
- **Shareable Public Reports & Dynamic Open Graph Images:** Generates unique `/report/[reportId]` URLs with PII stripped, interactive Recharts visualizations, print/PDF export, copy/native share controls, and dynamic `1200x630` PNG Open Graph cards.
- **Lead Capture & Transactional Emails:** Saves reports to PostgreSQL, deduplicates identical submissions per email and workload hash, and sends branded report summaries via Resend without losing saved reports if email delivery fails.
- **Abuse Protection & AI Budget Controls:** Enforces PostgreSQL-backed IP rate limiting (`RateLimitCounter`), strict request body-size caps, Zod schema validation, and a hard UTC daily Gemini spending cap (`AiDailyBudget`).

---

## Technology Stack

| Layer              | Technologies                                                                                                                            |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | Next.js 16.5 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide Icons |
| **Visualization**  | Recharts 3                                                                                                                              |
| **Backend & API**  | Next.js Route Handlers, Zod 4 validation, deterministic TypeScript pricing engine                                                       |
| **Database & ORM** | PostgreSQL (Neon), Prisma ORM 7 (`@prisma/adapter-pg`, `pg`)                                                                            |
| **AI Integration** | Google Gemini API (`@google/genai`) — server-side only                                                                                  |
| **Email Delivery** | Resend                                                                                                                                  |
| **Testing & CI**   | Vitest 5, React Testing Library, jsdom, ESLint 10, Prettier 3, GitHub Actions                                                           |
| **Deployment**     | Vercel                                                                                                                                  |

---

## Architecture

TokenWise keeps all sensitive credentials, rate-limit counters, database writes, and cost calculations on the server. The browser only interacts with Next.js pages and typed JSON API routes.

```mermaid
flowchart TD
  U["User Browser (/analyze, /reports, /pricing)"] -->|"Plain-English Input"| AI["POST /api/ai/extract-workload"]
  AI -->|"Rate Limit & Daily Budget Check"| DB[("Neon PostgreSQL")]
  AI -->|"Server-Side Prompt"| GM["Google Gemini API"]
  GM -->|"Strict JSON + Uncertain Flags"| U

  U -->|"Confirmed Workloads"| OPT["POST /api/optimize"]
  OPT -->|"6-Step Sequential Engine"| CAT["Centralized Pricing Catalog"]
  OPT -->|"Deterministic OptimizationReport"| U

  U -->|"Save & Share Report"| SAVE["POST /api/reports/save"]
  SAVE -->|"Recompute + Deduplicate + Persist"| DB
  SAVE -->|"Transactional Summary"| RS["Resend Email API"]
  SAVE -->|"Public Share ID"| PUB["GET /report/[reportId] + OG Image"]
```

### Primary User Workflow

1. **Input:** On `/analyze`, the user enters workloads manually or describes them in plain English using **Describe with AI**.
2. **Review & Confirm:** AI-extracted fields appear in editable workload cards with `Inferred` and `Needs confirmation` badges. Missing token counts must be supplied before submission.
3. **Optimize:** Submitting confirmed workloads calls `POST /api/optimize`, which returns a deterministic breakdown across all six optimization levers and renders the interactive results dashboard.
4. **Save & Share:** Submitting the optional lead form calls `POST /api/reports/save`, recalculates totals on the server, stores the report in PostgreSQL, emails a summary via Resend, and produces a shareable `/report/[reportId]` link.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design and scalability notes.

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (CI uses Node 22)
- **npm** 10+
- **PostgreSQL** database (e.g., [Neon](https://neon.tech))
- **Google Gemini API key** (optional if testing manual workload entry only)
- **Resend API key** (optional if testing report persistence without email delivery)

### 1. Clone and Install Dependencies

```powershell
git clone https://github.com/krithi30011996/LLM-Cost-Optimizer.git
cd "LLM-Cost-Optimizer"
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and populate your values:

```powershell
Copy-Item .env.example .env
```

### 3. Generate Prisma Client and Push Schema

```powershell
npm run db:generate
npm run db:push
```

### 4. Start the Development Server

On Linux / macOS:

```bash
npm run dev
```

On Windows (if Smart App Control blocks native `.node` SWC binaries, use WASM SWC bindings with webpack):

```powershell
$env:NEXT_TEST_WASM_DIR = "$PWD\node_modules\@next\swc-wasm-nodejs"
npx next dev --webpack
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

All environment variables are documented in [`.env.example`](./.env.example). Server-only keys are validated in [`src/lib/env.ts`](./src/lib/env.ts) and never exposed to client bundles.

| Variable                   | Scope       | Required                 | Example / Default                                              | Description                                                    |
| :------------------------- | :---------- | :----------------------- | :------------------------------------------------------------- | :------------------------------------------------------------- |
| `DATABASE_URL`             | Server-only | Yes (for DB features)    | `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full` | Neon PostgreSQL pooled connection string                       |
| `GEMINI_API_KEY`           | Server-only | Yes (for AI intake)      | `your-gemini-api-key`                                          | Google Gemini API key                                          |
| `GEMINI_MODEL`             | Server-only | No                       | `gemini-3.5-flash-lite`                                        | Gemini model ID used for workload extraction                   |
| `AI_DAILY_BUDGET_USD`      | Server-only | No                       | `1.00`                                                         | Hard UTC daily spending cap for Gemini extraction              |
| `AI_RATE_LIMIT_PER_MINUTE` | Server-only | No                       | `10`                                                           | Max AI extraction requests per IP per minute                   |
| `LEAD_RATE_LIMIT_PER_15M`  | Server-only | No                       | `5`                                                            | Max report save submissions per IP per 15 minutes              |
| `RESEND_API_KEY`           | Server-only | Yes (for email delivery) | `re_your_resend_api_key`                                       | Resend API key for transactional emails                        |
| `RESEND_FROM_EMAIL`        | Server-only | Yes (for email delivery) | `TokenWise <noreply@yourdomain.com>`                           | Verified sender email address                                  |
| `NEXT_PUBLIC_APP_URL`      | Public      | Yes                      | `http://localhost:3000`                                        | Canonical application URL for report links and Open Graph tags |

---

## Database

TokenWise uses **Prisma ORM 7** with `@prisma/adapter-pg` and **Neon PostgreSQL**, configured in [`prisma7.config.ts`](./prisma7.config.ts) and [`prisma/schema.prisma`](./prisma/schema.prisma).

### Schema Overview

- **Pricing Catalog (separate from user data):** `ProviderCatalog`, `ModelPricing`
- **Reports & Leads:** `WorkloadReport`, `WorkloadLine`, `Lead`, `EmailDelivery`
- **Shared Abuse Protection:** `RateLimitCounter`, `AiDailyBudget`

### Database Commands

```powershell
# Generate Prisma Client into src/generated/prisma
npm run db:generate

# Validate Prisma schema
npx prisma validate

# Push schema and indexes to PostgreSQL without resetting data
npm run db:push

# Open Prisma Studio GUI
npm run db:studio
```

---

## API Documentation

| Endpoint                   | Method | Purpose                                                                                                     | Validation & Controls                                                               |
| :------------------------- | :----- | :---------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `/api/health`              | `GET`  | Health check returning `{ status: "ok", service: "tokenwise", timestamp }`.                                 | Public, lightweight JSON response                                                   |
| `/api/ai/extract-workload` | `POST` | Extracts structured workload lines from plain-English text using Gemini.                                    | `32 KB` max body, Zod schema, shared IP rate limit (`429`), daily UTC AI budget cap |
| `/api/optimize`            | `POST` | Runs the deterministic 6-step cost optimization engine on confirmed workload lines.                         | `64 KB` max body, `WorkloadFormSchema` Zod validation                               |
| `/api/reports/save`        | `POST` | Recalculates costs server-side, deduplicates by `(email, inputHash)`, saves report/lead, emails via Resend. | `64 KB` max body, `SaveReportRequestSchema`, shared IP rate limit (`429`)           |
| `/api/reports/[shareId]`   | `GET`  | Retrieves a PII-stripped saved report summary by `shareId`.                                                 | `shareId` length guard (`<= 64`), excludes `Lead` and `EmailDelivery` records       |

---

## Testing and Code Quality

All quality checks and automated tests have been verified against the current codebase:

| Check          | Command                | Verified Result                              |
| :------------- | :--------------------- | :------------------------------------------- |
| **Formatting** | `npm run format:check` | Passed                                       |
| **Linting**    | `npm run lint`         | Passed (`0` errors)                          |
| **Type-Check** | `npm run type-check`   | Passed (`tsc --noEmit`, `0` errors)          |
| **Unit & UI**  | `npm run test`         | Passed (`10` test files, `49` tests passing) |
| **Prod Build** | `npm run build`        | Passed (`14` routes compiled cleanly)        |

- **Test Documentation:** See [TESTS.md](./TESTS.md) for details on every test suite.
- **CI Workflow:** [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs `npm ci`, `npx prisma generate`, `format:check`, `lint`, `type-check`, `test`, and `build` on every push and pull request to `main`.

---

## Deployment

### Vercel Deployment Steps

1. Provision a **Neon PostgreSQL** database and copy the **pooled** connection string (`?sslmode=verify-full`).
2. Push the database schema from your local environment without resetting data:
   ```powershell
   npx prisma generate
   npx prisma validate
   npx prisma db push
   ```
3. Import the GitHub repository in **Vercel** (`vercel.com/new`, Framework Preset: **Next.js**).
4. Add all variables from [Environment Variables](#environment-variables) in **Vercel Project Settings -> Environment Variables**, setting `NEXT_PUBLIC_APP_URL` to your `https://<your-app>.vercel.app` URL.
5. Deploy. Vercel runs `npm install` (which executes `postinstall: prisma generate`) followed by `npm run build`.

### Troubleshooting

- **`PrismaClient` missing during build:** Confirm `postinstall` (`prisma generate`) is present in `package.json`.
- **PostgreSQL SSL warning or connection error:** Use `?sslmode=verify-full` with Neon's `-pooler` hostname.
- **Email delivery fails while report saves:** Reports are persisted independently of Resend; verify your sending domain in Resend and check `RESEND_FROM_EMAIL`.
- **Open Graph links point to `localhost:3000`:** Set `NEXT_PUBLIC_APP_URL` to your deployed HTTPS origin and redeploy.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── prisma/
│   └── schema.prisma               # PostgreSQL models, relations, and indexes
├── public/                         # Static assets (brand logo)
├── src/
│   ├── app/
│   │   ├── analyze/                # Workload Analyzer page
│   │   ├── api/                    # Route Handlers (health, ai, optimize, reports)
│   │   ├── pricing/                # Pricing Intelligence catalog page
│   │   ├── report/[reportId]/      # Public PII-stripped report + dynamic OG image
│   │   ├── reports/                # Saved reports directory & legacy redirect
│   │   ├── settings/               # Theme & localStorage workspace settings
│   │   ├── globals.css             # Tailwind v4 theme tokens & print/motion rules
│   │   ├── layout.tsx              # Root layout & font configuration
│   │   └── page.tsx                # Landing page
│   ├── components/
│   │   ├── charts/                 # Recharts visualizations
│   │   ├── landing/                # Hero preview & FAQ accordion
│   │   ├── layout/                 # Header, footer, app shell, brand logo
│   │   ├── pricing/                # Filterable pricing catalog view
│   │   ├── results/                # Results dashboard, lead capture, public report
│   │   ├── ui/                     # Reusable UI primitives
│   │   └── workload/               # AI intake panel & manual workload cards
│   ├── constants/                  # App-wide metadata constants
│   ├── hooks/                      # localStorage persistence hook
│   ├── lib/
│   │   ├── ai/                     # Gemini client, prompt builder, rate limit, budget
│   │   ├── calculations/           # 6-step deterministic optimization engine
│   │   ├── email/                  # Resend transactional email service
│   │   ├── pricing/                # Centralized provider/model pricing catalog
│   │   ├── reports/                # Report persistence & PII-stripped public loader
│   │   ├── security/               # Request size & client IP extraction guards
│   │   ├── utils/                  # Shared className utilities
│   │   ├── validations/            # Zod schemas for workloads, AI intake, and leads
│   │   ├── db.ts                   # Singleton PrismaPg client
│   │   └── env.ts                  # Server-side Zod environment validation
│   └── types/                      # Shared API response types
├── tests/                          # Vitest unit & React Testing Library suites
├── .env.example                    # Safe environment variable template
├── ARCHITECTURE.md                 # System & database architecture documentation
├── next.config.ts                  # Next.js 16 configuration
├── package.json                    # Dependencies and npm scripts
└── prisma7.config.ts               # Prisma 7 datasource configuration
```

---

## Security

- **Secret Isolation:** Server-only keys (`DATABASE_URL`, `GEMINI_API_KEY`, `RESEND_API_KEY`) are accessed exclusively in server modules and guarded by `typeof window !== "undefined"` runtime checks in [`src/lib/env.ts`](./src/lib/env.ts). `.env*` files are excluded via `.gitignore`.
- **Server-Side Validation & Recalculation:** All API payloads enforce strict byte limits (`32 KB` / `64 KB`) and Zod validation. `POST /api/reports/save` recalculates all costs on the server rather than trusting client-submitted totals.
- **Shared Rate Limiting & AI Budget Cap:** Both `/api/ai/extract-workload` and `/api/reports/save` enforce PostgreSQL-backed per-IP sliding-window rate limits, and Gemini intake stops automatically when `AI_DAILY_BUDGET_USD` is exhausted.
- **Public Report Privacy:** `/report/[reportId]`, `/api/reports/[shareId]`, and Open Graph image generation strictly omit `Lead` emails, company names, roles, spend bands, and `EmailDelivery` records.

---

## Limitations and Future Improvements

### Current Scope

- **Static Pricing Catalog:** Model pricing is maintained in TypeScript ([`src/lib/pricing/data.ts`](./src/lib/pricing/data.ts)) with recorded verification dates and source URLs rather than live-scraped from provider pages.
- **Assigned Heuristic Defaults:** Routing optimization uses a configurable default simple/complex traffic split, and Meterline's 20% committed capacity discount is an assignment assumption rather than a verified provider contract rate.
- **No User Accounts:** Reports are saved anonymously via `shareId` without authentication or workspace login.

### Planned Improvements

- Automated pricing-catalog sync checks and price-drop alert notifications for workloads already near optimal spend.
- Optional user authentication and team workspaces for organizing historical reports.
- Support for CSV / OpenTelemetry log import to derive token distributions directly from production traces.

---

## Author

Built by **Krithi** — [GitHub Profile](https://github.com/krithi30011996)
