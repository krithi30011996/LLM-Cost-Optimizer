# TokenWise — LLM Cost Optimizer

TokenWise is a full-stack web application for analyzing, modeling, and optimizing Large Language Model (LLM) API workloads and costs across providers.

> **Current Status:** Phase 1 (Project Foundation, Architecture, and Tooling) is complete. Core domain features will be implemented in Phase 2 based on the assignment requirements.

## Tech Stack

- **Framework:** Next.js (App Router) + React + TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui + Lucide Icons
- **Visualization:** Recharts
- **Validation:** Zod
- **Database & ORM:** PostgreSQL (Neon) + Prisma ORM
- **AI Extraction:** Google Gemini API (`@google/genai`)
- **Email:** Resend
- **Testing:** Vitest + React Testing Library
- **Tooling:** ESLint + Prettier (`prettier-plugin-tailwindcss`)
- **Deployment:** Vercel

## Project Structure

```text
src/
  app/              # Next.js App Router pages, layouts, and API route handlers
  components/
    ui/             # shadcn/ui primitives
    layout/         # Shared Header, Footer, and shell components
    workload/       # Workload input & AI extraction UI (Phase 2)
    results/        # Cost breakdown & recommendation views (Phase 2)
    charts/         # Recharts data visualizations (Phase 2)
  lib/
    env.ts          # Server-only Zod-validated environment configuration
    db.ts           # Singleton Prisma Client
    utils.ts        # Shared className merge helper (cn)
    utils/          # Domain formatting & utility helpers
    validations/    # Zod schemas for API & form validation
    pricing/        # Provider/model pricing catalogs
    calculations/   # Deterministic token & cost calculation engine
    ai/             # Gemini API integration & prompt/schema wrappers
  hooks/            # Custom React hooks
  types/            # Shared TypeScript interfaces & types
  constants/        # Application-wide constants
prisma/
  schema.prisma     # PostgreSQL schema definition
tests/              # Vitest unit & integration tests
public/             # Static assets
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` (or `.env.local`) and provide your credentials:

```bash
cp .env.example .env
```

### 3. Generate Prisma Client

```bash
npm run db:generate
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command                | Description                              |
| :--------------------- | :--------------------------------------- |
| `npm run dev`          | Start Next.js development server         |
| `npm run build`        | Build production bundle                  |
| `npm run start`        | Start production server                  |
| `npm run lint`         | Run ESLint                               |
| `npm run type-check`   | Run TypeScript compiler (`tsc --noEmit`) |
| `npm run format`       | Format codebase with Prettier            |
| `npm run format:check` | Check Prettier formatting                |
| `npm run test`         | Run Vitest test suite                    |
| `npm run db:generate`  | Generate Prisma Client                   |
| `npm run db:push`      | Push Prisma schema to PostgreSQL         |
| `npm run db:studio`    | Open Prisma Studio                       |
