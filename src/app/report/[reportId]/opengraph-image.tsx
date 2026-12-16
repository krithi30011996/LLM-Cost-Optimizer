import { ImageResponse } from "next/og";
import { getPublicReport } from "@/lib/reports/get-public-report";

export const alt = "TokenWise LLM Cost Optimization Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;

  let data = null;
  try {
    data = await getPublicReport(reportId);
  } catch {
    data = null;
  }

  if (!data) {
    return new Response("Not Found", { status: 404 });
  }

  const { report } = data;
  const monthlySavings = formatUsd(report.monthlySavingsUsd);
  const annualSavings = formatUsd(report.annualSavingsUsd);
  const currentCost = formatUsd(report.currentMonthlyCostUsd);
  const optimizedCost = formatUsd(report.optimizedMonthlyCostUsd);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "linear-gradient(135deg, #09090b 0%, #18181b 100%)",
        color: "#fafafa",
        padding: "56px 64px",
        fontFamily: "sans-serif",
      }}
    >
      {/* Top Brand Row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "#10b981",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 800,
              color: "#09090b",
            }}
          >
            T
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "28px", fontWeight: 700 }}>TokenWise</span>
            <span style={{ fontSize: "15px", color: "#a1a1aa" }}>
              LLM Cost Optimizer
            </span>
          </div>
        </div>

        <div
          style={{
            padding: "8px 18px",
            borderRadius: "999px",
            border: "1px solid #3f3f46",
            fontSize: "16px",
            color: "#d4d4d8",
          }}
        >
          {report.savingsPercentage}% Cost Reduction
        </div>
      </div>

      {/* Center Savings Hero */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <span
          style={{
            fontSize: "20px",
            color: "#a1a1aa",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          Projected Monthly Savings
        </span>
        <span
          style={{
            fontSize: "84px",
            fontWeight: 800,
            color: "#34d399",
            lineHeight: 1.05,
          }}
        >
          {monthlySavings}
        </span>
        <span style={{ fontSize: "28px", color: "#e4e4e7" }}>
          {annualSavings} projected annual savings
        </span>
      </div>

      {/* Bottom Cost Comparison Cards */}
      <div style={{ display: "flex", gap: "24px" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            background: "rgba(255,255,255,0.04)",
            border: "1px solid #27272a",
            borderRadius: "14px",
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: "16px", color: "#a1a1aa" }}>
            Current Monthly Spend
          </span>
          <span style={{ fontSize: "34px", fontWeight: 700 }}>
            {currentCost}
          </span>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            background: "rgba(16,185,129,0.08)",
            border: "1px solid rgba(52,211,153,0.35)",
            borderRadius: "14px",
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: "16px", color: "#6ee7b7" }}>
            Optimized Monthly Spend
          </span>
          <span style={{ fontSize: "34px", fontWeight: 700, color: "#34d399" }}>
            {optimizedCost}
          </span>
        </div>
      </div>
    </div>,
    {
      ...size,
    }
  );
}
