import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ShareReportBar } from "@/components/results/share-report-bar";

describe("ShareReportBar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("copies report URL to clipboard and displays success notification", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <ShareReportBar
        reportUrl="https://tokenwise.example.com/report/abc123xyz"
        shareTitle="TokenWise Report"
        shareText="Check out these savings"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /copy report link/i }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "https://tokenwise.example.com/report/abc123xyz"
      );
      expect(
        screen.getByText(/report link copied to clipboard/i)
      ).toBeInTheDocument();
    });
  });

  it("invokes navigator.share when native sharing is supported", async () => {
    const shareMock = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "share", {
      value: shareMock,
      configurable: true,
    });

    render(
      <ShareReportBar
        reportUrl="https://tokenwise.example.com/report/abc123xyz"
        shareTitle="TokenWise Report"
        shareText="Check out these savings"
      />
    );

    const shareButton = screen.getByRole("button", { name: /^share$/i });
    fireEvent.click(shareButton);

    await waitFor(() => {
      expect(shareMock).toHaveBeenCalledWith({
        title: "TokenWise Report",
        text: "Check out these savings",
        url: "https://tokenwise.example.com/report/abc123xyz",
      });
    });
  });
});
