"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { logAudit } from "@/lib/audit";

/** Client follow-up — "I also do not see a reset/change password button within the portal
 *  when I login as a partner." Every signed-in role gets this, not just partners — there was
 *  no self-service password change anywhere in the real app before this.
 *
 *  /review finding (deep-dive pass) — this didn't wrap requireSessionOrThrow() in try/catch
 *  like every other action in this app does, so the one real way it can throw (the session
 *  being valid when the Settings page rendered but the account getting deactivated — H1's own
 *  scenario — in the moment between that and clicking "Update password") would hit Next's
 *  production error redaction instead of returning a clean message, the exact bug class every
 *  other action here was already fixed for. Closed the same way. */
export async function changePasswordAction(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  try {
    const session = await requireSessionOrThrow();
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };
    if (newPassword !== confirmPassword) return { error: "New password and confirmation don't match." };

    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { passwordHash: true } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return { error: "Current password is incorrect." };
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    // Clears any leftover plaintext temp password too — this is now a real, user-chosen
    // credential, so there's nothing left to show an admin in the "Account credentials" table.
    await prisma.user.update({ where: { id: session.user.id }, data: { passwordHash, tempPassword: null } });
    await logAudit({ actorId: session.user.id, action: "USER_EDIT", entityType: "User", entityId: session.user.id, after: { passwordChanged: true } });

    return { success: "Password updated." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't update your password." };
  }
}
