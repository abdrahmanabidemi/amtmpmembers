import { config } from "../config.js";

export interface SendPasswordResetEmailParams {
  to: string;
  fullName: string;
  resetUrl: string;
  resetCode: string;
  expiresMinutes: number;
}

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  provider?: "resend" | "dev_console";
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sends a password reset email containing both a one-click reset link and a 6-digit code
 * via Resend HTTP API (zero extra npm dependencies, fully serverless-safe on Netlify Functions).
 */
export async function sendPasswordResetEmail(
  params: SendPasswordResetEmailParams
): Promise<EmailSendResult> {
  const apiKey = config.resendApiKey;
  const fromAddress = config.emailFrom;

  const safeName = escapeHtml(params.fullName || "Member");
  const safeUrl = escapeHtml(params.resetUrl);
  const safeCode = escapeHtml(params.resetCode);
  const expiryLabel =
    params.expiresMinutes >= 60
      ? `${Math.round(params.expiresMinutes / 60)} hour${Math.round(params.expiresMinutes / 60) === 1 ? "" : "s"}`
      : `${params.expiresMinutes} minutes`;

  const subject = "AMTMP Member Portal — Password Reset Code & Link";

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #0e623a; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #d4af37;">
        <div style="font-size: 12px; color: #fef08a; font-weight: 700; letter-spacing: 0.5px;">
          ASSOCIATION OF MEDICAL AND TRADITIONAL MEDICINE PRACTITIONERS (AMTMP)
        </div>
        <h1 style="font-size: 20px; margin: 6px 0 0 0; font-weight: 800;">Password Reset Request</h1>
      </div>

      <div style="padding: 24px; background-color: #ffffff; line-height: 1.6; font-size: 15px;">
        <p style="margin-top: 0;">Dear <strong>${safeName}</strong>,</p>
        <p>We received a request to reset the password for your AMTMP Member Portal account.</p>

        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
          <div style="font-size: 12px; color: #166534; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
            Your 6-Digit Reset Code
          </div>
          <div style="font-size: 30px; font-weight: 900; color: #0e623a; letter-spacing: 6px; margin-top: 6px;">
            ${safeCode}
          </div>
        </div>

        <p style="text-align: center; margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background-color: #0e623a; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 28px; border-radius: 6px; font-size: 15px;">
            Reset My Password
          </a>
        </p>

        <p style="font-size: 13px; color: #475569;">
          You can either click the button above or enter the 6-digit code on the AMTMP Member Login screen.
          This code and link will expire in <strong>${expiryLabel}</strong> and can only be used once.
        </p>

        <p style="font-size: 12px; color: #64748b; word-break: break-all;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${safeUrl}" style="color: #0e623a;">${safeUrl}</a>
        </p>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
          If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
        </p>
      </div>
    </div>
  `;

  const text = [
    `Association of Medical and Traditional Medicine Practitioners (AMTMP)`,
    ``,
    `Dear ${params.fullName || "Member"},`,
    ``,
    `We received a request to reset your AMTMP Member Portal password.`,
    ``,
    `Your 6-digit reset code: ${params.resetCode}`,
    `Or open this link to set a new password: ${params.resetUrl}`,
    ``,
    `This code and link expire in ${expiryLabel} and can only be used once.`,
    `If you did not request this, you can safely ignore this message.`,
  ].join("\n");

  if (!apiKey) {
    if (!config.isProduction) {
      console.log(
        `[AMTMP Email Dev Preview] Password reset for ${params.to} | Code: ${params.resetCode} | Link: ${params.resetUrl}`
      );
      return { sent: true, configured: false, provider: "dev_console" };
    }
    return {
      sent: false,
      configured: false,
      error: "Email delivery service is not configured yet.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject,
        html,
        text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("[AMTMP Email Error]: Resend API returned", response.status, errorText);
      return {
        sent: false,
        configured: true,
        provider: "resend",
        error: `Email provider error (${response.status}).`,
      };
    }

    return { sent: true, configured: true, provider: "resend" };
  } catch (err: any) {
    console.error("[AMTMP Email Error]:", err?.message || err);
    return {
      sent: false,
      configured: true,
      provider: "resend",
      error: err?.message || "Failed to send password reset email.",
    };
  }
}
