import { beforeEach, describe, expect, it } from "vitest";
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

describe("WorkloadAnalyzer", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders default workload line and allows adding and removing lines", async () => {
    renderAnalyzer();

    await waitFor(() => {
      expect(screen.getByDisplayValue("Workload #1")).toBeInTheDocument();
    });

    // Add a second workload line
    fireEvent.click(screen.getByRole("button", { name: /add workload/i }));
    expect(screen.getByDisplayValue("Workload #2")).toBeInTheDocument();

    // Remove both lines to trigger empty state
    fireEvent.click(screen.getByRole("button", { name: /remove workload 1/i }));
    fireEvent.click(screen.getByRole("button", { name: /remove workload 1/i }));

    expect(screen.getByText(/no workload lines added/i)).toBeInTheDocument();
  });

  it("validates fields with Zod and shows validation errors on invalid input", async () => {
    renderAnalyzer();

    await waitFor(() => {
      expect(screen.getByDisplayValue("Workload #1")).toBeInTheDocument();
    });

    const requestsInput = screen.getByLabelText(/monthly request volume/i);
    fireEvent.change(requestsInput, { target: { value: "0" } });

    fireEvent.click(
      screen.getByRole("button", { name: /confirm & validate workload/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/monthly requests must be at least 1/i)
      ).toBeInTheDocument();
    });
  });

  it("persists workload edits to localStorage and restores them on remount", async () => {
    const { unmount } = renderAnalyzer();

    await waitFor(() => {
      expect(screen.getByDisplayValue("Workload #1")).toBeInTheDocument();
    });

    const nameInput = screen.getByDisplayValue("Workload #1");
    fireEvent.change(nameInput, { target: { value: "Customer Support Bot" } });

    const requestsInput = screen.getByLabelText(/monthly request volume/i);
    fireEvent.change(requestsInput, { target: { value: "250000" } });

    unmount();

    // Remount to simulate browser reload
    renderAnalyzer();

    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Customer Support Bot")
      ).toBeInTheDocument();
      expect(screen.getByDisplayValue("250000")).toBeInTheDocument();
    });
  });
});
