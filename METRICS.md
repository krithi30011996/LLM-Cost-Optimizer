# TokenWise — Product Metrics & Instrumentation Plan

## North Star Metric

**Qualified Optimization Reports Saved per Week**
_(Defined as saved reports via `/api/reports/save` where `currentMonthlyCostUsd >= $500` and `monthlySavingsUsd >= $50`.)_

**Why this metric (and not DAU):** TokenWise is a diagnostic infrastructure tool, not a daily-habit app. A healthy engineer uses it once per quarter or before a launch, saves or shares a credible report, and acts on it. Measuring qualified saved reports captures both real product value (meaningful savings found) and commercial intent (willingness to persist and share).

---

## Three Input Metrics

1. **Analyzer Completion Rate:** Percentage of `/analyze` visitors who confirm at least one valid workload line and reach `/api/optimize`. Measures form friction and AI extraction accuracy.
2. **AI Intake Edit-to-Confirm Rate:** Percentage of Gemini-extracted workloads that users edit and confirm rather than abandoning. Measures prompt quality and whether `uncertainFields` flags build trust.
3. **Public Report Share Rate:** Percentage of saved reports whose `/report/[reportId]` link is copied, shared, or opened by a second visitor. Measures viral B2B distribution inside engineering teams.

---

## What to Instrument First

Before adding complex analytics, instrument four server-side events with minimal PII:

1. `ai_extraction_completed` (`status`, `workload_count`, `uncertain_field_count`, `latency_ms`)
2. `optimization_run_completed` (`line_count`, `current_monthly_usd`, `savings_usd`, `status`)
3. `report_saved` (`share_id`, `duplicate`, `email_status`)
4. `public_report_viewed` (`share_id`, `referrer_domain`)

---

## Pivot / Direction-Change Signal

If **Analyzer Completion Rate drops below 20%** or **>60% of AI extractions are abandoned before confirmation** over two consecutive weeks, stop optimizing downstream report features and pivot the intake UX toward **CSV/JSON usage-log upload or direct provider API-key read-only import**—because manual token estimation is proving too high-friction for target engineers.
