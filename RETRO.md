# TokenWise — Engineering Retrospective

## 1. Hardest Bug and Debugging Process

The hardest debugging chain occurred while getting the Next.js 16 production build and local dev server working on Windows. First, Windows Application Control blocked the native `@next/swc-win32-x64-msvc` `.node` binary, causing `next build` and `next dev` to fail immediately. Inspecting `node_modules/next/dist/build/swc/index.js` revealed that Next.js falls back to WASM bindings when `NEXT_TEST_WASM_DIR` points to `@next/swc-wasm-nodejs` alongside `--webpack`. However, switching to `--webpack` exposed a second issue: `localhost:3000` rendered completely unstyled HTML. Checking `next.config.ts` and `.next/static/css` showed that `create-next-app` had wired Tailwind CSS v4 solely through `turbopack.rules` (`@tailwindcss/turbopack`) without generating a `postcss.config.mjs`. Installing `@tailwindcss/postcss` and adding `postcss.config.mjs` produced the full 56 KB compiled stylesheet. Finally, `next build --webpack` failed during page-data collection on `/api/ai/extract-workload` with `TypeError: f.Gaxios is not a constructor`, resolved by adding `serverExternalPackages: ["@google/genai"]` in `next.config.ts`, followed by wrapping `usePathname()` and dynamic `params` in `<Suspense>` to satisfy Next.js 16's `cacheComponents` prerendering rules.

---

## 2. A Decision Reversed During Development

Two technical decisions were reversed once real runtime constraints surfaced. First, I initially attempted to keep `export const dynamic = "force-dynamic"` on `/report/[reportId]` to force server-side rendering of database-backed reports. Under Next.js 16's `cacheComponents: true` configuration, `next build` explicitly rejected `export const dynamic`, so I reversed that approach and restructured the route to stream dynamic Prisma queries inside a `<Suspense>` boundary (`PublicReportContent`), keeping the shell prerenderable while ensuring fresh database reads. Second, in `useLocalStorage`, I initially hydrated persisted form state inside a `useEffect` calling `setState`. ESLint's React 19 `react-hooks/set-state-in-effect` rule flagged this as an anti-pattern that causes cascading renders, so I replaced it with `useSyncExternalStore` and a `window` storage event subscription. I also consolidated the earlier `/reports/[shareId]` path to `/report/[reportId]` with a server redirect so shared URLs matched the cleaner singular convention.

---

## 3. How the Intake Prompt Evolved

The Gemini workload extraction prompt in `src/lib/ai/prompt.ts` evolved from a simple JSON-extraction instruction into a tightly constrained, catalog-grounded contract. Initially, an unconstrained prompt risked two failure modes: hallucinating non-existent model IDs (like `gpt-4-turbo-latest`) that would break deterministic pricing lookups, and silently inventing token counts when users omitted them (for example, _"a nightly ticket classification job handling 200,000 tickets"_ without stating token lengths). To solve both, I dynamically injected the exact `MODEL_PRICING_CATALOG` provider/model pairs into the system prompt and added strict Zod `superRefine` validation (`isValidProviderModelPair`) that rejects any unknown model ID. I also instructed Gemini to emit `null` for unstated numeric fields, populate `uncertainFields` with human-readable reasons, and list deduced values in `inferredFields`. Finally, I wrapped user input in `<user_workload_description>` XML tags, lowered `temperature` to `0.1`, and enforced a human confirmation gate before any extracted line can reach the cost engine.

---

## 4. AI Coding Tools Used, Their Mistakes, and How They Were Checked

I used an AI coding assistant throughout the build for scaffolding, TypeScript refactoring, documentation, and test authoring. Several concrete mistakes were caught through strict compiler, linter, and test checks rather than trusting generated code at face value. First, the assistant initially generated `asChild` props on `shadcn/ui` `Button` and `TooltipTrigger` components and nested a `<button>` inside `TooltipTrigger`; `tsc --noEmit` and React Testing Library's DOM hydration warnings caught that `shadcn@4.24.1` is built on `@base-ui/react` rather than Radix UI. Second, `z.coerce.number()` in `WorkloadLineSchema` silently coerced `null` values (produced when `Number.NaN` round-tripped through `JSON.stringify` in `localStorage`) into `0`, which our UI test caught and led to an explicit `z.preprocess` guard. Third, Prisma 7 required an explicit `@prisma/adapter-pg` driver adapter in `src/lib/db.ts`. Every module was verified with `npm run lint`, `npm run type-check`, `npm run test` (49 tests), and `next build --webpack`.

---

## 5. Self-Rating

- **Discipline (8/10):** Maintained strict phase boundaries, avoided fabricating pricing or customer data, and ran full lint, type-check, and test gates after edits. Deducted points because real customer interviews and live Vercel deployment remain pending user execution.
- **Code Quality (9/10):** Clean separation between UI, Zod validation, server-only AI/email/DB adapters, and pure deterministic TypeScript calculation services, with 49 automated tests and zero lint/type errors.
- **Design Sense (8/10):** Built a clean, high-contrast SaaS interface with clear hierarchy, accessible tooltips, responsive layouts, and honest sample-data labeling; visual polish could still be refined further after live user testing.
- **Problem-Solving (9/10):** Methodically diagnosed Windows Smart App Control SWC blocks, missing PostCSS config in webpack mode, `@google/genai` server bundling, and Next.js 16 `cacheComponents` `<Suspense>` constraints.
- **Product Thinking (8/10):** Prioritized anti-double-counting math, honest `<$50/mo` thresholds, human-in-the-loop AI confirmation, and PII-stripped shareable OG reports.
