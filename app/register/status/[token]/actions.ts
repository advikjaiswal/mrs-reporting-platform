"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { logAudit } from "@/lib/audit";

/**
 * Client follow-up — "only after the organisation has been verified and approved should
 * its representatives be able to create their individual user profiles." The registration
 * token is the only way into this — it's looked up here independently of whatever the
 * page last rendered, so a stale client (or someone replaying an old request) can't create
 * an account for an org that was PENDING a moment ago and still is. Public sibling of
 * createUserAction (app/app/admin/actions.ts), scoped to PARTNER_ORG only, with the person
 * choosing their own password directly — there's no admin in this loop to hand them a
 * temporary one.
 */
export async function registerUserForOrgAction(
  token: string,
  _prevState: { error?: string; success?: boolean } | undefined,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!name || !email || !password) return { error: "Name, email and password are required." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords don't match." };

  const org = await prisma.organisation.findFirst({ where: { registrationToken: token }, select: { id: true, verificationStatus: true } });
  if (!org) return { error: "This registration link isn't recognised." };
  // /review finding — "hasn't been verified yet" was misleading for a REJECTED org (implies
  // still pending, not reviewed-and-declined) — reachable if an admin rejects an org after
  // someone already has this page open showing the old VERIFIED state. Generic wording covers
  // both without a stale/wrong implication either way; the gate itself was already correctly
  // an allow-list on exactly VERIFIED, not a deny-list on REJECTED.
  if (org.verificationStatus !== "VERIFIED") return { error: "This organisation's verification status has changed. Please refresh this page." };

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
    // actually prevents the duplicate, so this catches that race as the same friendly
    // message instead of an unhandled Prisma error reaching the user.
    return { error: "An account with that email already exists. Try signing in instead." };
  }

  // No signed-in actor here — same reasoning as completePasswordResetAction last round:
  // the person creating their own account via this link IS the actor.
  await logAudit({ actorId: user.id, organisationId: org.id, action: "USER_CREATE", entityType: "User", entityId: user.id, after: { email, name, role: "PARTNER_ORG", selfRegistered: true } });

  return { success: true };
}
