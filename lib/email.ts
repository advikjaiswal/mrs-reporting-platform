import { Resend } from "resend";

/**
 * Checklist follow-up — "you'll be able to access all the data... maybe on your email."
 * Infra is built and wired into a daily cron (app/api/cron/email-report/route.ts) and a
 * manual "Send now" admin action, but is INACTIVE until RESEND_API_KEY is set — every call
 * here checks for it and returns a clear, typed "not configured" result instead of throwing,
 * so the rest of the app never breaks because an email couldn't be sent. Once a key is
 * provided (Vercel env var) and a sending domain is verified in Resend, this starts working
 * with no code change needed.
 */

export interface EmailAttachment {
  filename: string;
  content: Buffer;
}

export type SendReportEmailResult = { sent: true; id: string } | { sent: false; reason: string };

function getResendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  return key ? new Resend(key) : null;
}

/** Comma-separated recipient list from REPORT_EMAIL_RECIPIENTS, trimmed and filtered. */
export function reportEmailRecipients(): string[] {
  return (process.env.REPORT_EMAIL_RECIPIENTS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

export async function sendReportEmail(params: { subject: string; html: string; attachments: EmailAttachment[] }): Promise<SendReportEmailResult> {
  const resend = getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY is not set yet — email delivery is wired up but inactive." };

  const recipients = reportEmailRecipients();
  if (recipients.length === 0) return { sent: false, reason: "REPORT_EMAIL_RECIPIENTS is not set — no one is configured to receive this." };

  // REPORT_EMAIL_FROM must be an address on a domain verified in the Resend dashboard;
  // resend.dev's shared sandbox address works for testing but isn't meant for real delivery.
  const from = process.env.REPORT_EMAIL_FROM ?? "MRS Reporting Platform <onboarding@resend.dev>";

  const { data, error } = await resend.emails.send({
    from,
    to: recipients,
    subject: params.subject,
    html: params.html,
    attachments: params.attachments.map((a) => ({ filename: a.filename, content: a.content })),
  });

  if (error) return { sent: false, reason: error.message };
  return { sent: true, id: data?.id ?? "" };
}

export type SendEmailResult = { sent: true; id: string } | { sent: false; reason: string };

/** Single-recipient send (the password reset link, for example) — same "not configured"
 *  handling as sendReportEmail, just not tied to the fixed REPORT_EMAIL_RECIPIENTS list. */
export async function sendEmail(params: { to: string; subject: string; html: string }): Promise<SendEmailResult> {
  const resend = getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY is not set yet — email delivery is wired up but inactive." };

  const from = process.env.REPORT_EMAIL_FROM ?? "MRS Reporting Platform <onboarding@resend.dev>";
  const { data, error } = await resend.emails.send({ from, to: [params.to], subject: params.subject, html: params.html });

  if (error) return { sent: false, reason: error.message };
  return { sent: true, id: data?.id ?? "" };
}
