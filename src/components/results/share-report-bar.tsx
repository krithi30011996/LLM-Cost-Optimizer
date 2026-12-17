"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Printer, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShareReportBarProps {
  reportUrl: string;
  shareTitle: string;
  shareText: string;
}

const emptySubscribe = () => () => {};

export function ShareReportBar({
  reportUrl,
  shareTitle,
  shareText,
}: ShareReportBarProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const canNativeShare = useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
      setShareFeedback("Report link copied to clipboard.");
      setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setShareFeedback(
        "Could not copy automatically—copy the URL from your browser."
      );
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: reportUrl,
      });
      setShareFeedback("Report shared.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setShareFeedback("Unable to open native share sheet.");
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="gap-1.5"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Link Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy Report Link
            </>
          )}
        </Button>

        {canNativeShare && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleNativeShare}
            className="gap-1.5"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => window.print()}
          className="gap-1.5 print:hidden"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print
        </Button>
      </div>

      {shareFeedback && (
        <p
          role="status"
          className="text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          {shareFeedback}
        </p>
      )}
    </div>
  );
}
