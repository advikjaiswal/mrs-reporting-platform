"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { logAudit } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * Client follow-up round 3 — "Create a User Profile" as a fully independent flow, no token.
 * `organisationId` comes from the dropdown the person just picked on this same page, but it's
 * re-validated fresh against the database here regardless of what the client claims — the
 * VERIFIED check happens server-side on every submission, so this can't be bypassed by
 * crafting a request for an org that isn't actually verified. Replaces the old
 * registerUserForOrgAction (app/register/status/[token]/actions.ts, removed), same validation,
 * just keyed by organisationId instead of a token. Multiple people can independently do this
 * for the same verified org — no state carried between visits, matching the client's "multiple
 * users should be able to create individual profiles under the same verified organisation."
 */
export async function createUserProfileAction(
  _prevState: { error?: string; success?: boolean } | undefined,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const organisationId = String(formData.get("organisationId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!organisationId) return { error: "Select your organisation first." };
  if (!name || !email || !password) return { error: "Name, email and password are required." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords don't match." };

  const h = await headers();
  const ip = getClientIp(h);
  const allowed = await checkRateLimit(`signup-user:${ip}`, 5, 60 * 60 * 1000);
  if (!allowed) return { error: "Too many attempts from this connection recently. Please try again later." };

  const org = await prisma.organisation.findUnique({ where: { id: organisationId }, select: { id: true, verificationStatus: true, isFundingAgency: true } });
  // Funding agencies are never offered in this page's dropdown (see page.tsx's query), but
  // that's a client-side list, not a trust boundary — re-checked here so a crafted request for
  // a funding agency's id can't self-register a PARTNER_ORG account under it regardless.
  // Same "couldn't be found" message as a genuinely missing org — never confirms the id
  // belongs to a real (just restricted) organisation.
  if (!org || org.isFundingAgency) return { error: "That organisation couldn't be found. Please pick it from the list again." };
  if (org.verificationStatus !== "VERIFIED") return { error: "This organisation hasn't been verified yet — ask your VIC Point of Contact." };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with that email already exists. Try signing in instead." };

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await prisma.user.create({
      data: { email, name, role: "PARTNER_ORG", passwordHash, organisationId: org.id },
    });
  } catch {
    // Two concurrent submissions with the same email can both pass the findUnique check
    // above before either writes — the DB's own unique constraint on User.email is what
    // actually prevents the duplicate.
    return { error: "An account with that email already exists. Try signing in instead." };
  }

  // No signed-in actor here — the person creating their own account IS the actor, same
  // reasoning as completePasswordResetAction.
  await logAudit({ actorId: user.id, organisationId: org.id, action: "USER_CREATE", entityType: "User", entityId: user.id, after: { email, name, role: "PARTNER_ORG", selfRegistered: true } });

  return { success: true };
}
