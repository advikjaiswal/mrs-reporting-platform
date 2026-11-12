"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { logAudit } from "@/lib/audit";

/** Completes a reset started by sendPasswordResetLinkAction (app/app/admin/actions.ts) — no
 *  session required, the token itself is the credential. Single-use: cleared on success so the
 *  same emailed link can't be replayed, and time-limited (set at send time, checked here). */
export async function completePasswordResetAction(
  token: string,
  _prevState: { error?: string; success?: boolean } | undefined,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (newPassword.length < 8) return { error: "Password must be at least 8 characters." };
  if (newPassword !== confirmPassword) return { error: "Passwords don't match." };

  const user = await prisma.user.findUnique({ where: { resetToken: token }, select: { id: true, resetTokenExpiresAt: true } });
  if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    return { error: "This reset link is invalid or has expired. Ask an Admin to send a new one." };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, tempPassword: null, resetToken: null, resetTokenExpiresAt: null, failedLoginAttempts: 0, lockedUntil: null },
  });
  // No signed-in actor here — the user resetting their own password via an emailed link IS
  // the actor, same reasoning as a self-service password change.
  await logAudit({ actorId: user.id, action: "PASSWORD_RESET_COMPLETED", entityType: "User", entityId: user.id, after: { passwordReset: true } });

  return { success: true };
}
