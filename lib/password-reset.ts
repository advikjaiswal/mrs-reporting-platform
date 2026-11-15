import { randomBytes } from "crypto";
import { prisma } from "@/lib/db/client";
import { sendEmail, type SendEmailResult } from "@/lib/email";
import { logAudit } from "@/lib/audit";

const RESET_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * /review finding (deep-dive pass) — `user.name` below used to be interpolated straight into
 * this email's HTML body unescaped. It's a free-text field the account owner chose themselves
 * at signup (`createUserProfileAction`, which also doesn't verify the `email` they typed in —
 * a documented, accepted tradeoff on its own). Chained together: anyone could self-register a
 * name containing HTML markup against an arbitrary, unverified email address, then have a VIC
 * admin's "send password reset link" action deliver that markup, embedded in a real email, to
 * whatever inbox was typed in — not necessarily the registrant's own. Low real-world severity
 * on its own (most HTML email clients neutralize `<script>`/event-handler execution, and
 * Resend isn't even configured in this deployment yet), but there's no reason to leave a free
 * trust boundary (anyone-chosen display name) unescaped in an HTML body when escaping it costs
 * nothing and breaks nothing for a legitimate name.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * /review finding — sendPasswordResetLinkAction (admin-triggered) and
 * requestPasswordResetAction (self-service) independently duplicated the token generation,
 * TTL, link shape, and email copy. Pulled into one function both call, so there's one place
 * to change the TTL/token size/email wording, and one place that logs the audit entry — the
 * self-service path was missing PASSWORD_RESET_LINK_SENT entirely before this.
 *
 * `actorId` is the admin's session.user.id for the admin-triggered path, or the user's own
 * id for self-service (same self-attribution reasoning as completePasswordResetAction: the
 * person requesting their own reset IS the actor).
 */
export async function issuePasswordResetToken(
  user: { id: string; name: string; email: string },
  origin: string,
  actorId: string
): Promise<{ link: string; email: SendEmailResult }> {
  const token = randomBytes(32).toString("hex");
  await prisma.user.update({ where: { id: user.id }, data: { resetToken: token, resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) } });

  const link = `${origin}/reset-password/${token}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: "Reset your MRS Reporting Platform password",
    html: `<p>Hi ${escapeHtml(user.name)},</p><p>Use the link below to set a new password. It expires in 24 hours and can only be used once.</p><p><a href="${link}">${link}</a></p><p>If you didn't expect this, you can ignore this email.</p>`,
  });

  await logAudit({ actorId, action: "PASSWORD_RESET_LINK_SENT", entityType: "User", entityId: user.id, after: { emailSent: emailResult.sent } });
  return { link, email: emailResult };
}
