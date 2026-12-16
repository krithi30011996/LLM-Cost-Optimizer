import { Resend } from "resend";
import type { OptimizationReport } from "@/lib/calculations/types";
import type { LeadInput } from "@/lib/validations/lead";

if (typeof window !== "undefined") {
  throw new Error("send-report-email.ts must only be used on the server.");
}

export interface EmailSendResult {
  status: "sent" | "failed";
  providerMessageId?: string;
  errorMessage?: string;
}

export interface ResendClientLike {
  send(params: {
    from: string;
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<{ id?: string; error?: string }>;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildEmailContent(params: {
  lead: LeadInput;
  report: OptimizationReport;
  reportUrl: string;
}) {
  const { lead, report, reportUrl } = params;
  const greetingName = lead.companyName
    ? `${lead.companyName} team`
    : lead.role
      ? `${lead.role}`
      : "there";

  const monthlySavings = `$${report.monthlySavingsUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const annualSavings = `$${report.annualSavingsUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const currentCost = `$${report.currentMonthlyCostUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const optimizedCost = `$${report.optimizedMonthlyCostUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const subject =
    report.status === "already_optimized"
      ? "Your TokenWise LLM Cost Analysis Report"
      : `Your TokenWise Report: ${monthlySavings}/mo (${annualSavings}/yr) Potential Savings`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111827; background: #f9fafb; padding: 24px; margin: 0;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
    <div style="background: #111827; color: #ffffff; padding: 20px 24px;">
      <strong style="font-size: 18px; letter-spacing: -0.02em;">TokenWise</strong>
      <span style="display: block; font-size: 12px; color: #9ca3af; margin-top: 2px;">LLM Cost Optimizer</span>
    </div>
    <div style="padding: 24px;">
      <p style="margin-top: 0;">Hi ${escapeHtml(greetingName)},</p>
      <p style="color: #4b5563; line-height: 1.6;">${escapeHtml(report.honestResultMessage)}</p>

      <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #f3f4f6; border-radius: 8px;">
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb;">Current Monthly Cost</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">${currentCost}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb;">Optimized Monthly Cost</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">${optimizedCost}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb;">Monthly Savings</td>
          <td style="padding: 12px 16px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 700; color: #059669;">${monthlySavings} (${report.savingsPercentage}%)</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px;">Projected Annual Savings</td>
          <td style="padding: 12px 16px; text-align: right; font-weight: 700; color: #059669;">${annualSavings}</td>
        </tr>
      </table>

      <div style="margin: 24px 0; text-align: center;">
        <a href="${escapeHtml(reportUrl)}" style="display: inline-block; background: #111827; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">
          View Full Saved Report
        </a>
      </div>

      <p style="font-size: 12px; color: #6b7280; margin-bottom: 0;">
        Direct link: <a href="${escapeHtml(reportUrl)}" style="color: #374151;">${escapeHtml(reportUrl)}</a>
      </p>
    </div>
  </div>
</body>
</html>`.trim();

  const text = [
    `Hi ${greetingName},`,
    "",
    report.honestResultMessage,
    "",
    `Current Monthly Cost: ${currentCost}`,
    `Optimized Monthly Cost: ${optimizedCost}`,
    `Monthly Savings: ${monthlySavings} (${report.savingsPercentage}%)`,
    `Annual Savings: ${annualSavings}`,
    "",
    `View your saved report: ${reportUrl}`,
    "",
    "— TokenWise (LLM Cost Optimizer)",
  ].join("\n");

  return { subject, html, text };
}

export async function sendReportEmail(params: {
  lead: LeadInput;
  report: OptimizationReport;
  shareId: string;
  appUrl: string;
  apiKey?: string;
  fromEmail?: string;
  client?: ResendClientLike;
}): Promise<EmailSendResult> {
  const reportUrl = `${params.appUrl.replace(/\/$/, "")}/report/${params.shareId}`;
  const { subject, html, text } = buildEmailContent({
    lead: params.lead,
    report: params.report,
    reportUrl,
  });

  const from = params.fromEmail ?? "TokenWise <onboarding@resend.dev>";

  try {
    if (params.client) {
      const res = await params.client.send({
        from,
        to: params.lead.email,
        subject,
        html,
        text,
      });
      if (res.error) {
        return { status: "failed", errorMessage: res.error };
      }
      return { status: "sent", providerMessageId: res.id };
    }

    if (!params.apiKey) {
      return {
        status: "failed",
        errorMessage: "RESEND_API_KEY is not configured on the server.",
      };
    }

    const resend = new Resend(params.apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: params.lead.email,
      subject,
      html,
      text,
    });

    if (error) {
      return { status: "failed", errorMessage: error.message };
    }

    return {
      status: "sent",
      providerMessageId: data?.id,
    };
  } catch (err) {
    return {
      status: "failed",
      errorMessage:
        err instanceof Error ? err.message : "Failed to send report email.",
    };
  }
}
