import { randomBytes } from "crypto";
import { prisma } from "@/lib/db/client";
import { sendEmail, type SendEmailResult } from "@/lib/email";
import { logAudit } from "@/lib/audit";

const RESET_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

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
    html: `<p>Hi ${user.name},</p><p>Use the link below to set a new password. It expires in 24 hours and can only be used once.</p><p><a href="${link}">${link}</a></p><p>If you didn't expect this, you can ignore this email.</p>`,
  });

  await logAudit({ actorId, action: "PASSWORD_RESET_LINK_SENT", entityType: "User", entityId: user.id, after: { emailSent: emailResult.sent } });
  return { link, email: emailResult };
}
