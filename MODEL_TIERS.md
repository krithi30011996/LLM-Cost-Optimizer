# TokenWise — Model Quality Tiers by Task Type

This document organizes the models in `src/lib/pricing/data.ts` into quality tiers across the six TokenWise workload task types. Placements are grounded in public benchmarks/leaderboards (such as **LMSYS Chatbot Arena**, **SWE-bench Verified**, **LiveCodeBench**, **GPQA Diamond**, and **Berkeley Function Calling Leaderboard / τ-bench**) and official provider capability documentation.

> **Important:** Models placed in the same tier are **not** claimed to be interchangeable or strictly equivalent across all edge cases. Quality tiers indicate suitability ranges for cost-optimization routing, subject to workload-specific evaluation.

---

## 1. Chat (Conversational Assistants & Support)

| Tier                    | Models                                                                                                                      | Evidence & Rationale                                                                                                                     |
| :---------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `gpt-4o`, `claude-opus-5-5`, `gemini-2.5-pro`                                                                               | Consistently top-ranked on LMSYS Chatbot Arena for instruction adherence, nuance, and multi-turn coherence.                              |
| **Mid-tier / Balanced** | `claude-sonnet-5-5`, `gemini-2.5-flash`, `mistral-small-4`, `llama-3.3-70b-versatile`, `llama-4-maverick-17b-128e-instruct` | Strong conversational fluency and low latency at 3x–10x lower token cost than frontier models; well-suited when _"Good enough is fine"_. |
| **Economy**             | `gpt-4o-mini`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `deepseek-flash`                                                | Viable for FAQ bots, scripted support flows, and high-volume chat where _"Cheapest that works"_ is acceptable.                           |

---

## 2. Classification / Extraction (Structured JSON, Routing, Tagging)

| Tier                    | Models                                                                                                                 | Evidence & Rationale                                                                                                                                                                                           |
| :---------------------- | :--------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `gpt-4o`, `claude-sonnet-5-5`                                                                                          | Recommended only when extraction requires complex schema disambiguation or ambiguous legal/medical nuance.                                                                                                     |
| **Mid-tier / Balanced** | `gemini-2.5-flash`, `mistral-small-4`, `llama-4-maverick-17b-128e-instruct`                                            | Reliable structured output / JSON mode at low latency.                                                                                                                                                         |
| **Economy**             | `gpt-4o-mini`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `ministral-3-8b`, `deepseek-flash`, `llama-3.1-8b-instant` | **Primary recommendation** for classification and entity extraction. Provider docs and structured-output benchmarks show small models achieve high accuracy on bounded schemas at a fraction of frontier cost. |

---

## 3. Summarization (Documents, Transcripts, Digests)

| Tier                    | Models                                                                                | Evidence & Rationale                                                                                                     |
| :---------------------- | :------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `claude-opus-5-5`, `gemini-2.5-pro`, `gpt-4o`                                         | Best for dense, high-stakes synthesis (e.g., multi-document financial or legal briefs) where omission errors are costly. |
| **Mid-tier / Balanced** | `claude-sonnet-5-5`, `gemini-2.5-flash`, `mistral-large-4`, `llama-3.3-70b-versatile` | `gemini-2.5-flash` (1M context) and `claude-sonnet-5-5` (200K context) handle long transcripts with high faithfulness.   |
| **Economy**             | `gpt-4o-mini`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `deepseek-flash`          | Effective for short-to-medium article summaries, meeting notes, and batch digest generation.                             |

---

## 4. Code Generation (Autocomplete, Refactoring, Test Authoring)

| Tier                    | Models                                                                      | Evidence & Rationale                                                                                                                                 |
| :---------------------- | :-------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-2.5-pro`, `deepseek-v4-pro` | Top performers on **SWE-bench Verified** and **LiveCodeBench**; strong multi-file reasoning and tool use.                                            |
| **Mid-tier / Balanced** | `o3-mini`, `gemini-2.5-flash`, `mistral-large-4`, `llama-3.3-70b-versatile` | `o3-mini` provides dedicated STEM/code reasoning at lower per-token rates than frontier models (note: reasoning tokens count toward output).         |
| **Economy**             | `gpt-4o-mini`, `deepseek-flash`                                             | Suitable for boilerplate generation, simple SQL/regex synthesis, or inline completions; not recommended for complex multi-file architecture changes. |

---

## 5. RAG / Q&A (Grounded Retrieval & Citation)

| Tier                    | Models                                                                                | Evidence & Rationale                                                                                                                                            |
| :---------------------- | :------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `claude-opus-5-5`, `gemini-2.5-pro`, `gpt-4o`                                         | Strongest grounding faithfulness and resistance to hallucination when retrieved chunks contain conflicting facts.                                               |
| **Mid-tier / Balanced** | `claude-sonnet-5-5`, `gemini-2.5-flash`, `mistral-large-4`, `llama-3.3-70b-versatile` | Strong context utilization; `gemini-2.5-flash` (1M window) and `claude-sonnet-5-5` (95% cache read discount) pair especially well with large retrieved corpora. |
| **Economy**             | `gpt-4o-mini`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`                            | Viable for clean, single-document Q&A with narrow retrieval scope.                                                                                              |

---

## 6. Agentic / Multi-Step (Tool Calling, Planning, Autonomous Loops)

| Tier                    | Models                                                                                | Evidence & Rationale                                                                                                                                                          |
| :---------------------- | :------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontier**            | `claude-opus-5-5`, `claude-sonnet-5-5`, `gpt-4o`, `gemini-2.5-pro`, `deepseek-v4-pro` | Agentic loops compound small error rates across steps; **BFCL** and **τ-bench** evaluations favor frontier and reasoning-capable models for reliable multi-turn tool calling. |
| **Mid-tier / Balanced** | `o3-mini`, `gemini-2.5-flash`, `mistral-large-4`                                      | Viable for constrained workflows (2–4 deterministic tool calls) with strict schema validation.                                                                                |
| **Economy**             | _Not recommended for autonomous loops_                                                | Economy models are best reserved for single-step routing/classification _inside_ an agent rather than the core planner.                                                       |

---

## Where Engineering Judgment Was Applied

1. **Separating Planner vs. Worker in Agentic Workloads:** Even when a user selects _"Cheapest that works"_, TokenWise avoids recommending 8B-class economy models as primary multi-step planners because compounding tool-call errors typically increase retry costs.
2. **Reasoning Token Output Multiplier:** Models with internal chain-of-thought (`o3-mini`, `deepseek-v4-pro`) are flagged as `reasoningCapable: true` because their effective output token count—and therefore bill—can be higher than non-reasoning models on identical prompts.
3. **Cross-Generation Naming:** Because providers release and deprecate models on different cadences (e.g., Anthropic 5.5 series, DeepSeek V4 series, Gemini 2.5 series), placements are anchored by published capability tier and context window rather than assuming version-number parity across vendors.
