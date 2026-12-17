# TokenWise — Unit Economics & Path to \$1M ARR

> **Disclosure:** TokenWise is a newly built product with **zero verified production revenue or conversion data** to date. All financial figures below are explicit **planning assumptions**, clearly separated from verified infrastructure pricing.

---

## 1. Verified Cost Inputs vs. Business Assumptions

- **Verified Data (from `PRICING_SOURCES.md`):**
  - Gemini 2.5 Flash extraction cost is ~\$0.001–\$0.003 per plain-English intake call (capped server-side by `AI_DAILY_BUDGET_USD`).
  - Hosting/database costs on Vercel + Neon PostgreSQL + Resend start at \$0–\$50/month at early volume and scale sub-linearly.
- **Business Assumptions (Unverified):** All contract sizes, conversion rates, gross margins, and CAC figures below are modeling assumptions for Meterline's commercial funnel.

---

## 2. Core Unit Economics Assumptions

- **Target Commercial Offer:** Meterline Committed Capacity / Managed LLM Routing platform.
- **Contract Size (ACV) Assumptions:**
  - _Mid-Market / Growth SaaS Tier:_ **\$1,000/month** (**\$12,000 ACV**) for startups spending \$5k–\$25k/month on LLMs (where a 20–40% savings covers the fee 2x–4x over).
  - _Scale Tier:_ **\$2,500/month** (**\$30,000 ACV**) for teams spending \$25k+/month.
  - _Blended Assumed ACV:_ **\$15,000/year** (\$1,250/month).
- **Gross Margin Assumption:** **80%** (20% COGS covering inference routing overhead, telemetry storage, and support), yielding **\$12,000 gross profit/year** per converted customer.
- **Estimated Customer Lifetime Value (LTV):** Assuming a 24-month average retention (4.2% monthly churn), **LTV = \$15,000 × 2 × 0.80 = \$24,000**.

---

## 3. Funnel Conversion & CAC by Channel

- **Assumed Funnel Rates:**
  - **Report-to-Call Conversion:** **12%** of qualified leads (companies with >\$1,000/month identified savings who save a report) book a discovery/architecture call.
  - **Call-to-Customer Conversion:** **25%** of discovery calls convert to a paid Meterline contract.
  - **End-to-End Report-to-Customer Rate:** `12% × 25% = 3.0%` (~33 qualified saved reports per closed customer).
- **Assumed Customer Acquisition Cost (CAC) by Channel:**
  - _Organic Content / `Show HN` / Shareable OG Reports:_ **\$450 CAC** (engineering/founder time amortized across organic leads). Payback period: **< 1 month**.
  - _Founder-Led Outbound (Product Hunt / GitHub teardowns):_ **\$1,200 CAC** (outbound research + call time). Payback period: **~1.2 months**.
  - _Meterline Existing Telemetry Wedge:_ **\$200 CAC** (in-product upsell). Payback period: **< 1 month**.
  - _Blended CAC:_ **\$650** (LTV:CAC ≈ **36.9x** if assumptions hold; even at 3x higher CAC of \$2,000, LTV:CAC remains **12x**).

---

## 4. Conditions Required to Reach \$1M ARR in 18 Months

To reach **\$1,000,000 ARR** at a blended **\$15,000 ACV**, Meterline needs **67 net active paying customers** (or ~75 gross customers accounting for early churn):

1. **Funnel Volume:** At a `3.0%` report-to-customer conversion rate, TokenWise must generate **~2,500 qualified saved reports** over 18 months (~140 qualified reports/month, or ~35/week).
2. **Traffic Required:** Assuming 20% of `/analyze` completions save a report, that requires **~700 completed workload analyses/month** (~23/day).
3. **Qualification Filter:** Keeping the >\$1,000/month savings highlight focused on real production spenders prevents sales cycles from clogging on hobbyist (<\$50/mo) workloads.
4. **Retention:** Net dollar retention $\ge 105\%$ as customer token volumes grow naturally over 18 months.
