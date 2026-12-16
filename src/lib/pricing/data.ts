import type { ModelPricingEntry, ProviderOption } from "@/lib/pricing/schemas";

export const PRICING_LAST_VERIFIED_DATE = "2026-12-16";

export const PROVIDERS: readonly ProviderOption[] = [
  {
    id: "openai",
    name: "OpenAI",
    description: "GPT-4o, GPT-4o mini, and o-series reasoning models",
    officialPricingUrl: "https://openai.com/api/pricing/",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude 5.5 Opus, Sonnet, and Haiku models",
    officialPricingUrl: "https://www.anthropic.com/pricing",
  },
  {
    id: "google",
    name: "Google Gemini",
    description: "Gemini 2.5 Pro, Flash, and Flash-Lite models",
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  {
    id: "mistral",
    name: "Mistral",
    description: "Mistral Large 4, Mistral Small 4, and Ministral 3 models",
    officialPricingUrl: "https://mistral.ai/pricing",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek-V4-Pro and DeepSeek-V4.1-Flash models",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  {
    id: "groq",
    name: "Groq (Hosted Open-Weight)",
    description: "Hosted Llama 3.3, Llama 4, and Llama 3.1 models",
    officialPricingUrl: "https://groq.com/pricing",
  },
] as const;

export const MODEL_PRICING_CATALOG: readonly ModelPricingEntry[] = [
  // =========================================================================
  // 1. OpenAI
  // =========================================================================
  {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    contextWindow: 128_000,
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
    caching: {
      supported: true,
      cacheReadPricePer1M: 1.25,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "Automatic prefix caching (50% off input); no write surcharge.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 1.25,
      outputPricePer1M: 5.0,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: false,
      bestForTasks: ["chat", "rag_qa", "summarization", "agentic_multistep"],
      benchmarkNotes:
        "General-purpose flagship multimodal model with strong instruction following.",
    },
    officialPricingUrl: "https://openai.com/api/pricing/",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "o3-mini",
    name: "o3-mini",
    provider: "openai",
    contextWindow: 200_000,
    inputPricePer1M: 1.1,
    outputPricePer1M: 4.4,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.55,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "Automatic prefix caching (50% off input); no write surcharge.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.55,
      outputPricePer1M: 2.2,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "mid-tier",
      reasoningCapable: true,
      bestForTasks: ["code_generation", "agentic_multistep"],
      benchmarkNotes:
        "STEM and coding reasoning model; internal reasoning tokens count toward output billing.",
    },
    officialPricingUrl: "https://openai.com/api/pricing/",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    provider: "openai",
    contextWindow: 128_000,
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.075,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "Automatic prefix caching (50% off input); no write surcharge.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.075,
      outputPricePer1M: 0.3,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "economy",
      reasoningCapable: false,
      bestForTasks: ["classification_extraction", "chat", "summarization"],
      benchmarkNotes:
        "Low-cost workhorse for structured extraction, routing, and high-volume chat.",
    },
    officialPricingUrl: "https://openai.com/api/pricing/",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },

  // =========================================================================
  // 2. Anthropic
  // =========================================================================
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    contextWindow: 200_000,
    inputPricePer1M: 4.0,
    outputPricePer1M: 20.0,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.2,
      cacheWrite5mPricePer1M: 5.0,
      cacheWrite1hPricePer1M: 8.0,
      notes:
        "5m TTL write = 1.25x input; 1h TTL write = 2.0x input; 95% off read.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 2.0,
      outputPricePer1M: 10.0,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: true,
      bestForTasks: ["agentic_multistep", "code_generation", "rag_qa"],
      benchmarkNotes:
        "Flagship Anthropic model for complex multi-step coding and deep analysis.",
    },
    officialPricingUrl: "https://www.anthropic.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    contextWindow: 200_000,
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.1,
      cacheWrite5mPricePer1M: 2.5,
      cacheWrite1hPricePer1M: 4.0,
      notes:
        "5m TTL write = 1.25x input; 1h TTL write = 2.0x input; 95% off read.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 1.0,
      outputPricePer1M: 5.0,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "mid-tier",
      reasoningCapable: true,
      bestForTasks: ["code_generation", "chat", "rag_qa", "agentic_multistep"],
      benchmarkNotes:
        "Balanced price/performance tier widely used for production coding and RAG.",
    },
    officialPricingUrl: "https://www.anthropic.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    contextWindow: 200_000,
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.5,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.01,
      cacheWrite5mPricePer1M: 0.125,
      cacheWrite1hPricePer1M: 0.2,
      notes:
        "Base rates apply to prompts <= 100K tokens; >100K billed at $0.50/$2.50.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.05,
      outputPricePer1M: 0.25,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "economy",
      reasoningCapable: false,
      bestForTasks: ["classification_extraction", "summarization", "chat"],
      benchmarkNotes:
        "High-speed economy tier for <= 100K-token classification and summarization.",
    },
    officialPricingUrl: "https://www.anthropic.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
    pricingNotes: "Rates shown are for prompts <= 100K tokens.",
  },

  // =========================================================================
  // 3. Google Gemini
  // =========================================================================
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "google",
    contextWindow: 1_000_000,
    inputPricePer1M: 1.25,
    outputPricePer1M: 10.0,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.125,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "90% off cached read; separate hourly cache storage fee applies.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.625,
      outputPricePer1M: 5.0,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: true,
      bestForTasks: ["code_generation", "rag_qa", "agentic_multistep"],
      benchmarkNotes:
        "Flagship 1M-context reasoning model; rates shown for prompts <= 200K tokens.",
    },
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
    pricingNotes: "Prompts > 200K tokens are billed at $2.50 in / $15.00 out.",
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "google",
    contextWindow: 1_000_000,
    inputPricePer1M: 0.3,
    outputPricePer1M: 2.5,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.03,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "90% off cached read; separate hourly cache storage fee applies.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.15,
      outputPricePer1M: 1.25,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "mid-tier",
      reasoningCapable: true,
      bestForTasks: ["chat", "rag_qa", "summarization", "code_generation"],
      benchmarkNotes:
        "High-throughput hybrid reasoning model with 1M context window.",
    },
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    provider: "google",
    contextWindow: 1_000_000,
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.4,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.01,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes:
        "90% off cached read; cache storage billed at $1.00 / 1M tokens / hr.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.05,
      outputPricePer1M: 0.2,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "economy",
      reasoningCapable: false,
      bestForTasks: ["classification_extraction", "summarization"],
      benchmarkNotes:
        "Cost-optimized Gemini tier for high-volume extraction and classification.",
    },
    officialPricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },

  // =========================================================================
  // 4. Mistral
  // =========================================================================
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    contextWindow: 128_000,
    inputPricePer1M: 0.7,
    outputPricePer1M: 2.1,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.07,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes: "90% discount on cached input tokens.",
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.35,
      outputPricePer1M: 1.05,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: true,
      bestForTasks: ["rag_qa", "code_generation", "agentic_multistep"],
      benchmarkNotes:
        "Mistral flagship generalist model with multilingual and coding strength.",
    },
    officialPricingUrl: "https://mistral.ai/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "mistral",
    contextWindow: 128_000,
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    caching: {
      supported: false,
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.075,
      outputPricePer1M: 0.3,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "mid-tier",
      reasoningCapable: false,
      bestForTasks: ["chat", "summarization", "classification_extraction"],
      benchmarkNotes:
        "Low-latency mid-tier Mistral model for enterprise chat and summarization.",
    },
    officialPricingUrl: "https://mistral.ai/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "ministral-3-8b",
    name: "Ministral 3 8B",
    provider: "mistral",
    contextWindow: 128_000,
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.15,
    caching: {
      supported: false,
    },
    batch: {
      supported: false,
    },
    quality: {
      tier: "economy",
      reasoningCapable: false,
      bestForTasks: ["classification_extraction"],
      benchmarkNotes:
        "Compact edge/economy model with symmetric input/output pricing.",
    },
    officialPricingUrl: "https://mistral.ai/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },

  // =========================================================================
  // 5. DeepSeek
  // =========================================================================
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek-V4-Pro",
    provider: "deepseek",
    contextWindow: 128_000,
    inputPricePer1M: 1.32,
    outputPricePer1M: 3.96,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.044,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes:
        "Peak rates shown. Off-peak (50% off): $0.66 miss / $0.022 hit / $1.98 out.",
    },
    batch: {
      supported: false,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: true,
      bestForTasks: ["code_generation", "agentic_multistep", "rag_qa"],
      benchmarkNotes:
        "DeepSeek V4 flagship reasoning/non-thinking unified model; peak rates used as baseline.",
    },
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
    pricingNotes:
      "Peak-hour pricing listed; 50% off-peak discount applies outside peak UTC windows.",
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek-V4.1-Flash",
    provider: "deepseek",
    contextWindow: 128_000,
    inputPricePer1M: 0.3,
    outputPricePer1M: 1.2,
    caching: {
      supported: true,
      cacheReadPricePer1M: 0.006,
      cacheWrite5mPricePer1M: 0,
      cacheWrite1hPricePer1M: null,
      notes:
        "Peak rates shown. Off-peak (50% off): $0.15 miss / $0.003 hit / $0.60 out.",
    },
    batch: {
      supported: false,
    },
    quality: {
      tier: "economy",
      reasoningCapable: true,
      bestForTasks: ["classification_extraction", "chat", "summarization"],
      benchmarkNotes:
        "High-throughput DeepSeek V4.1 Flash model with automatic disk context caching.",
    },
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
    pricingNotes:
      "DeepSeek publishes 2 active V4 models; peak rates listed as baseline.",
  },

  // =========================================================================
  // 6. Groq (Hosted Open-Weight)
  // =========================================================================
  {
    id: "llama-3.3-70b-versatile",
    name: "Llama 3.3 70B Versatile",
    provider: "groq",
    contextWindow: 128_000,
    inputPricePer1M: 0.59,
    outputPricePer1M: 0.79,
    caching: {
      supported: false,
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.295,
      outputPricePer1M: 0.395,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "flagship",
      reasoningCapable: false,
      bestForTasks: ["chat", "summarization", "rag_qa", "code_generation"],
      benchmarkNotes:
        "Flagship hosted open-weight 70B Llama model on Groq LPU inference.",
    },
    officialPricingUrl: "https://groq.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "llama-4-maverick-17b-128e-instruct",
    name: "Llama 4 Maverick 17B",
    provider: "groq",
    contextWindow: 131_072,
    inputPricePer1M: 0.2,
    outputPricePer1M: 0.6,
    caching: {
      supported: false,
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.1,
      outputPricePer1M: 0.3,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "mid-tier",
      reasoningCapable: false,
      bestForTasks: ["chat", "summarization", "classification_extraction"],
      benchmarkNotes:
        "MoE open-weight Llama 4 variant balancing throughput and quality.",
    },
    officialPricingUrl: "https://groq.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
  {
    id: "llama-3.1-8b-instant",
    name: "Llama 3.1 8B Instant",
    provider: "groq",
    contextWindow: 128_000,
    inputPricePer1M: 0.05,
    outputPricePer1M: 0.08,
    caching: {
      supported: false,
    },
    batch: {
      supported: true,
      inputPricePer1M: 0.025,
      outputPricePer1M: 0.04,
      discountPercent: 50,
      windowHours: 24,
    },
    quality: {
      tier: "economy",
      reasoningCapable: false,
      bestForTasks: ["classification_extraction"],
      benchmarkNotes:
        "Ultra-low-cost, ultra-low-latency 8B open-weight model for simple routing/extraction.",
    },
    officialPricingUrl: "https://groq.com/pricing",
    lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
  },
] as const;
