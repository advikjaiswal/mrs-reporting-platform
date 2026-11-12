"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/db/client";
import { issuePasswordResetToken } from "@/lib/password-reset";
import { checkRateLimit } from "@/lib/rate-limit";

const GENERIC_MESSAGE = "If that email is registered, we've sent a link to reset your password.";

/**
 * Client follow-up — self-service "Forgot password" on the login page, using the shared
 * issuePasswordResetToken (lib/password-reset.ts) the admin-triggered sendPasswordResetLinkAction
 * also calls. The real difference from that admin-triggered version: this is public, so it
 * ALWAYS returns the same generic message whether or not the email matched an account —
 * standard anti-enumeration practice. The admin-triggered version can safely show the real
 * link because only a trusted VIC admin sees it; here, showing the real link to whoever typed
 * in an email would hand them a working account-takeover link for someone else's account, so
 * the token only ever goes out by email, never back in this response.
 *
 * /review finding — the lookup + token issuance + email send used to run inline, so a request
 * for a real account took measurably longer (an extra DB write + a network call to Resend)
 * than one for a nonexistent account, even though the response text was identical — a timing
 * oracle for enumeration. Latent today since RESEND_API_KEY isn't set (sendEmail short-circuits
 * with no network call), but would activate the moment it is, with no code change needed.
 * Fixed with `after()`: the response returns immediately in both cases, and the real lookup/
 * token/email work (if any) happens afterward, off the response path entirely.
 *
 * /review finding — also rate-limited (lib/rate-limit.ts) by IP, same reasoning as /register:
 * this is a fully public, unauthenticated endpoint that could otherwise be hit in a loop to
 * email-bomb a real user once Resend is live, or to run volume enumeration via the timing gap
 * this same fix closes above.
 *
 * Needs RESEND_API_KEY + a verified sending domain configured in Vercel to actually deliver
 * — not configured as of this round. Until then this generates a token nobody receives; the
 * admin-triggered flow (which shows the link directly to the admin) is the working fallback.
 */
export async function requestPasswordResetAction(
  _prevState: { message?: string } | undefined,
  formData: FormData
): Promise<{ message: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  if (email) {
    const allowed = await checkRateLimit(`forgot-password:${ip}`, 5, 60 * 60 * 1000);
    if (allowed) {
      after(async () => {
        const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, active: true } });
        if (user && user.active) {
          await issuePasswordResetToken({ id: user.id, name: user.name, email }, origin, user.id);
        }
      });
    }
    // Rate-limited requests still return the generic message — telling a caller they've been
    // throttled would itself distinguish "real email, too many tries" from "fake email", a
    // narrower but real enumeration signal.
  }

  return { message: GENERIC_MESSAGE };
}
