"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db/client";

export async function loginAction(_prevState: { error?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "/app");

  // Checked ahead of signIn() so a locked-out user sees why, instead of the same generic
  // "Incorrect email or password" they'd get for a simple typo — auth.ts's authorize() still
  // enforces the lock itself either way; this is purely a clearer message for a real user.
  const existing = await prisma.user.findUnique({ where: { email }, select: { lockedUntil: true } });
  if (existing?.lockedUntil && existing.lockedUntil > new Date()) {
    const minutesLeft = Math.ceil((existing.lockedUntil.getTime() - Date.now()) / 60000);
    return { error: `Too many failed attempts. Try again in ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"}.` };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      // Credentials rejected — log the attempt against the user if one
      // exists, so repeated failures are visible in the audit trail (PRD
      // §13 lists LOGIN as an audited action; failures matter at least as
      // much as successes for a security log).
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        await logAudit({ actorId: user.id, action: "LOGIN_FAILED", entityType: "User", entityId: user.id });
      }
      return { error: "Incorrect email or password." };
    }
    throw error; // rethrow the framework's redirect signal (and genuine errors)
  }
}
