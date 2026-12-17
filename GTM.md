# TokenWise — Go-To-Market Strategy

## Target User & Company Stage

TokenWise targets **Engineering Leads, Staff/Principal AI Engineers, and Technical Founders** at **Seed to Series B B2B SaaS startups** (5–60 engineers) spending **\$1,500 to \$35,000+ per month** on LLM APIs across OpenAI, Anthropic, Google Gemini, or hosted open-weight endpoints. These teams have moved past prototype wrappers into multi-feature production AI—running customer-facing chat, RAG pipelines, classification jobs, and agentic workflows—without a dedicated FinOps team.

## The Trigger Moment

Teams reach for TokenWise at three specific inflection points:

1. **The Surprise Invoice:** Monthly OpenAI or Anthropic spend jumps 2x–4x after a feature launch or traffic spike, and leadership demands a cost-reduction plan before the next board update.
2. **Gross Margin Compression:** AI COGS erode SaaS gross margins below 70%, forcing the team to evaluate model tiering, prompt caching, or 24-hour batching.
3. **Architecture Refactoring:** Engineers are migrating away from a single frontier model across all endpoints and need concrete, defensible numbers before committing sprint capacity.

## Where They Spend Time Online

- **Technical Communities:** Hacker News (`Show HN`), r/LocalLLaMA, r/MachineLearning, and AI engineering Discord/Slack groups (Latent Space, MLOps Community).
- **Developer Social & Content:** X/Twitter AI engineering threads, GitHub repositories for LLM frameworks (Vercel AI SDK, LangChain, LlamaIndex), and Substack newsletters (Latent Space, Pragmatic Engineer).
- **Search & Comparison:** Queries around _"OpenAI vs Anthropic vs Gemini pricing"_, _"prompt caching calculator"_, and _"LLM cost optimization"_.

## First 100 Users in 30 Days (Zero Paid Ads)

1. **Open-Source Pricing Benchmark & Calculator Launch (Days 1–10):** Publish a `Show HN` and X thread breaking down real, non-overlapping savings math (showing why naive caching + batching calculators double-count savings), linking directly to `/analyze`. Target: 35–45 users.
2. **Shareable Public Report Loop (`/report/[reportId]`) (Days 7–21):** Every saved report generates a clean PNG Open Graph card showing monthly/annual savings without exposing company PII. Engineers share these cards in internal Slack channels, X threads, and founder groups, driving organic peer referrals. Target: 25–30 users.
3. **Targeted Direct Outreach (Days 5–30):** Message 60 founders/CTOs who recently launched AI features on Product Hunt, YC Launch, or Hacker News with a 2-minute teardown of their likely token shape and an invitation to run their workloads through TokenWise. Target: 20–30 users.
4. **Developer Content & Framework PRs (Days 10–30):** Publish two technical teardowns (_"When Anthropic 5-Minute Cache Writes Lose Money vs. OpenAI Auto-Caching"_ and _"Routing 40% of RAG Traffic Without Breaking Frontier Quality"_). Target: 15–20 users.

## Distribution Channel Unique to Meterline

**Meterline's Existing API Telemetry & Billing Wedge:** Meterline can embed a one-click **"Analyze with TokenWise"** export inside its existing usage dashboard or CLI. Instead of manually typing token counts, existing Meterline users pre-fill TokenWise directly from observed request/token telemetry and surface Meterline's 20% committed capacity offering whenever projected savings exceed \$1,000/month.

## Expected Week-One Metrics

- **Unique Visitors to `/`:** 350–500
- **Workload Analyzer Starts (`/analyze`):** 120–160 (~30–35% of visitors)
- **Confirmed Optimization Runs (`/api/optimize`):** 75–100
- **Saved Reports / Leads Captured (`/api/reports/save`):** 18–28 (~25% of completed runs)
- **Public Report Shares (`/report/[reportId]` views):** 40–70
