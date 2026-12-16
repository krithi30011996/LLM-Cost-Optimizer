import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkloadAnalyzer } from "@/components/workload/workload-analyzer";

function renderAnalyzer() {
  return render(
    <TooltipProvider>
      <WorkloadAnalyzer />
    </TooltipProvider>
  );
}

describe("WorkloadAnalyzer AI Intake & Confirmation Flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts workloads, flags missing values, requires user edit + confirmation", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            summary: "Extracted 1 workload with missing input tokens",
            workloads: [
              {
                label: "Nightly ticket classification",
                provider: "openai",
                model: "gpt-4o-mini",
                monthlyRequests: 200000,
                avgInputTokens: null,
                avgOutputTokens: 50,
                taskType: "classification_extraction",
                qualityRequirement: "cheapest",
                repeatedPrefixPct: 0,
                batchablePct: 100,
                inferredFields: ["provider", "model", "batchablePct"],
                uncertainFields: [
                  {
                    field: "avgInputTokens",
                    reason: "Ticket input token length was not provided.",
                  },
                ],
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    renderAnalyzer();

    await waitFor(() => {
      expect(
        screen.getByLabelText(/workload description/i)
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/workload description/i), {
      target: {
        value:
          "We run a nightly ticket classification job handling 200,000 tickets.",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /analyze my workload/i })
    );

    // Review banner and extracted line appear
    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Nightly ticket classification")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/review and confirm ai-extracted workloads/i)
      ).toBeInTheDocument();
      expect(screen.getByText("Needs confirmation")).toBeInTheDocument();
    });

    // Attempting to confirm while avgInputTokens is missing must fail validation
    fireEvent.click(
      screen.getByRole("button", { name: /confirm & validate workload/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/enter a valid average input token count/i)
      ).toBeInTheDocument();
    });

    // User fills the missing input tokens and confirms
    fireEvent.change(screen.getByLabelText(/avg input tokens \/ request/i), {
      target: { value: "600" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /confirm & validate workload/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/workload profile confirmed & validated/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/ai extracted · confirmed/i)).toBeInTheDocument();
    });
  });

  it("shows clear error and allows manual fallback when AI extraction fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: "PROVIDER_ERROR",
            message:
              "The AI extraction service is temporarily unavailable. You can continue with the manual workload form.",
          },
        }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      )
    );

    renderAnalyzer();

    await waitFor(() => {
      expect(
        screen.getByLabelText(/workload description/i)
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/workload description/i), {
      target: {
        value: "We run a customer support chatbot with 40,000 requests.",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /analyze my workload/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/ai extraction service is temporarily unavailable/i)
      ).toBeInTheDocument();
    });

    // Manual form remains usable
    expect(screen.getByDisplayValue("Workload #1")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /confirm & validate workload/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/workload profile confirmed & validated/i)
      ).toBeInTheDocument();
    });
  });
});
