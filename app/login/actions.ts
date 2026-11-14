"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db/client";
import { checkRateLimit } from "@/lib/rate-limit";

export async function loginAction(_prevState: { error?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "/app");

  // /investigate finding — register, signup/user, and forgot-password all got a DB-backed
  // IP throttle in an earlier round; login never did. The per-account lockout below (5
  // attempts -> 15 min) only protects ONE account at a time, so credential stuffing (many
  // different email addresses, each only a few guesses, from one IP) sailed straight
  // through. Threshold is higher and the window tighter than the other flows' 5/hour, since
  // login is hit by many legitimate different people sharing one office IP, not a rare
  // one-time action.
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const allowed = await checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
  if (!allowed) return { error: "Too many login attempts from this connection. Please wait a few minutes and try again." };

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
