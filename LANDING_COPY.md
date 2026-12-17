# TokenWise — Landing Page Copy

## Hero Headline (8 words)

**Stop Overpaying for Every LLM Token**

## Subheadline (23 words)

Map real AI workloads, model prompt caching and 24-hour batching without double-counting, and compare verified pricing across six leading LLM providers.

## Primary CTA

**Analyze My AI Costs**

---

## Social Proof Block _(Mocked — Placeholder Only)_

> **Note:** The social proof block below is **mocked placeholder copy** for layout and messaging review. No real customer logos or testimonials are claimed.

- _"We thought prompt caching and batching would cut our bill by 80%, but TokenWise showed the real non-overlapping 42% savings in two minutes."_ — **[Mocked] Engineering Lead, Series A SaaS**
- _"Having GPT-4o, Claude, Gemini, and Groq rates side by side without marketing fluff made our model-routing sprint an easy yes."_ — **[Mocked] Staff AI Engineer, B2B FinTech**

---

## Frequently Asked Questions (5)

### 1. Is my data stored?

Your workload inputs are auto-saved locally in your browser (`localStorage`) so you do not lose work on refresh. Calculation requests run statelessly on our server. Your workloads are only persisted to our PostgreSQL database if you explicitly submit your email to save and share a report—and public `/report/[reportId]` links strip all email addresses and company names.

### 2. How accurate is this?

All calculations use deterministic TypeScript math against verified, dated pricing from official provider pages (`PRICING_SOURCES.md`), never LLM-generated estimates. To avoid inflated numbers, optimizations run sequentially so savings never double-count. However, real-world bills still depend on actual token distributions, cache hit rates, and reasoning-token ratios.

### 3. What is the repeated input prefix percentage?

Providers like OpenAI, Anthropic, Google Gemini, Mistral, and DeepSeek discount static prompt prefixes (system instructions, tool schemas, or shared context) that repeat across calls. Entering this percentage lets TokenWise model provider-specific cache minimums, read discounts, and write fees.

### 4. Why does TokenWise ask if requests can wait up to 24 hours?

Asynchronous Batch APIs from OpenAI, Anthropic, Google Gemini, Mistral, and Groq offer up to 50% discounts for non-real-time jobs such as nightly summarization, bulk classification, or offline evaluations.

### 5. What if TokenWise finds less than \$50/month in savings?

We tell you honestly that your workload is already reasonably optimized rather than manufacturing fake savings, and suggest enabling price-drop alerts for future provider rate cuts.
