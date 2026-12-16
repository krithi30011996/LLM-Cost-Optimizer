"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question:
      "How does TokenWise estimate token usage if I only know request counts?",
    answer:
      "You can enter average input and output tokens per request for each workload line. As a rule of thumb, 1,000 tokens is roughly 750 English words. Include system prompts, retrieved RAG context, and conversation history in your input token estimate.",
  },
  {
    question: "What is the repeated input prefix percentage?",
    answer:
      "Many LLM providers discount cached prompt prefixes (such as long system instructions, few-shot examples, or shared documents) that repeat across requests. Entering the percentage of your input tokens that stays static helps model prompt-caching eligibility.",
  },
  {
    question: "Why does TokenWise ask if requests can wait up to 24 hours?",
    answer:
      "Asynchronous batch APIs from providers like OpenAI, Anthropic, and Google Gemini often offer substantial discounts for non-real-time workloads such as nightly summaries, bulk classification, or offline evaluations.",
  },
  {
    question: "Which LLM providers and models are supported?",
    answer:
      "TokenWise supports OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models like Llama 3.3 and 3.1 from a single centralized model catalog.",
  },
  {
    question: "Is my workload configuration saved if I refresh the page?",
    answer:
      "Yes. Your multi-line workload configuration is automatically persisted in your browser's localStorage so you can iterate without losing your inputs across reloads.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-border/70 border-border/70 bg-card divide-y rounded-xl border shadow-xs">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        const panelId = `faq-panel-${idx}`;
        const buttonId = `faq-trigger-${idx}`;

        return (
          <div key={item.question}>
            <button
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="hover:bg-muted/40 focus-visible:ring-ring flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="text-sm font-medium sm:text-base">
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  "text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200",
                  isOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-5 pb-4"
            >
              <p className="text-muted-foreground text-sm leading-relaxed">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
