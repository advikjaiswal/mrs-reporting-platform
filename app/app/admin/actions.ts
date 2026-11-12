"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg, canManageUsers } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { generateAndSendReportEmail } from "@/lib/report-email";
import type { SendEmailResult } from "@/lib/email";
import { issuePasswordResetToken } from "@/lib/password-reset";
import { uniqueOrgSlug } from "@/lib/org-slug";
import type { Role } from "@prisma/client";

/** Review item #7 — user/account administration is VIC_ADMIN ("Admin") and Super Admin only. */
async function requireUserManager() {
  const session = await requireSessionOrThrow();
  if (!canManageUsers(session.user)) throw new Error("Forbidden: only Admins and Super Admins can manage user accounts.");
  return session;
}

async function requireSuperAdmin() {
  const session = await requireSessionOrThrow();
  if (session.user.role !== "SUPER_ADMIN") throw new Error("Forbidden: Super Admin only.");
  return session;
}

export async function createUserAction(formData: FormData) {
  const session = await requireUserManager();

  const email = String(formData.get("email")).trim().toLowerCase();
  const name = String(formData.get("name")).trim();
  const role = String(formData.get("role")) as Role;
  const organisationId = formData.get("organisationId") ? String(formData.get("organisationId")) : null;
  const password = String(formData.get("password"));

  if (!email || !name || !role || !password) throw new Error("Missing required fields.");
  if (role === "PARTNER_ORG" && !organisationId) throw new Error("Partner Organisation users must be linked to an organisation.");
  // A VIC Admin (not Super Admin) may only ever create grantee accounts — never another
  // Admin, Super Admin, or reviewer-tier account.
  if (session.user.role === "VIC_ADMIN" && role !== "PARTNER_ORG") throw new Error("Forbidden: Admins can only create Partner Organisation accounts.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      role,
      passwordHash,
      // Review item #1 — kept in plaintext only until this user's first successful login
      // (auth.ts clears it then), shown in the credentials table below so a new account can
      // actually be handed off.
      tempPassword: password,
      organisationId: role === "PARTNER_ORG" ? organisationId : null,
    },
  });

  await logAudit({ actorId: session.user.id, action: "USER_CREATE", entityType: "User", entityId: user.id, after: { email, name, role } });
  revalidatePath("/app/admin/users");
}

export async function toggleUserActiveAction(userId: string, active: boolean) {
  const session = await requireUserManager();
  // A VIC Admin may only deactivate/reactivate grantee accounts, never another Admin,
  // Super Admin, or reviewer-tier account.
  if (session.user.role === "VIC_ADMIN") {
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (target?.role !== "PARTNER_ORG") throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  }
  await prisma.user.update({ where: { id: userId }, data: { active } });
  await logAudit({ actorId: session.user.id, action: "USER_DEACTIVATE", entityType: "User", entityId: userId, after: { active } });
  revalidatePath("/app/admin/users");
}

export async function verifyOrgAction(orgId: string) {
  const session = await requireUserManager();
  // Works from PENDING or REJECTED — an admin can change their mind later without a
  // separate "un-reject" action; clearing rejectionReason so a later rejection (if it ever
  // happens again) doesn't show a stale reason from last time.
  await prisma.organisation.update({
    where: { id: orgId },
    data: { verificationStatus: "VERIFIED", rejectionReason: null, verifiedAt: new Date(), verifiedById: session.user.id },
  });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_VERIFY", entityType: "Organisation", entityId: orgId });
  revalidatePath("/app/admin/users");
}

/** Client follow-up — organisation self-registration + approval workflow's reject path.
 *  Same manage-users gate as every other admin action here. No "un-reject" — verifyOrgAction
 *  itself already works from REJECTED, so approving later is just clicking Verify. */
export async function rejectOrgAction(orgId: string, reason: string) {
  const session = await requireUserManager();
  const trimmedReason = reason.trim();
  if (!trimmedReason) throw new Error("A reason is required so the organisation knows what to fix.");

  await prisma.organisation.update({
    where: { id: orgId },
    data: { verificationStatus: "REJECTED", rejectionReason: trimmedReason },
  });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_REJECT", entityType: "Organisation", entityId: orgId, after: { reason: trimmedReason } });
  revalidatePath("/app/admin/users");
}

/** Client follow-up — "how do we add an organisation while creating a temporary
 *  password? ... there is only a list I am able to select from and not add any new
 *  ones." Gives the Admin/Super Admin "Add a user" dropdown something to point at
 *  without needing a DB script. */
export async function createOrganisationAction(formData: FormData) {
  const session = await requireUserManager();

  const name = String(formData.get("name") ?? "").trim();
  const orgType = String(formData.get("orgType") ?? "").trim();
  // Client follow-up — "not every organisation might have a contact email/number, can you
  // make it optional?" Both are now nullable (schema + here); only name and type are required.
  const contactEmail = String(formData.get("contactEmail") ?? "").trim().toLowerCase() || null;
  const contactPhone = String(formData.get("contactPhone") ?? "").trim() || null;
  const states = String(formData.get("states") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name || !orgType) throw new Error("Organisation name and type are required.");

  const slug = await uniqueOrgSlug(name);
  const org = await prisma.organisation.create({ data: { name, slug, orgType, contactEmail, contactPhone, states } });
  await logAudit({ actorId: session.user.id, organisationId: org.id, action: "ORG_CREATE", entityType: "Organisation", entityId: org.id, after: { name, slug } });
  revalidatePath("/app/admin/users");
}

/** Client follow-up — "can you add an option to delete a user from the list?" A true hard
 *  delete, not a second deactivate. Submission/Organisation-verification attribution (both
 *  optional foreign keys) is cleared first so those records survive; AuditLog.actorId and
 *  Attachment.uploadedById are deliberately required, non-nullable foreign keys (the audit
 *  trail, PRD §13, must stay intact even after an account is gone) — so by default an account
 *  with any real history (a login, an upload) can't be hard-deleted, and that's surfaced as a
 *  clear message pointing at Deactivate instead, rather than a raw database error.
 *
 *  Client follow-up (round 2) — "we are unable to delete the test organisations and accounts."
 *  Every login writes a LOGIN AuditLog row, so under the rule above literally no account that
 *  was ever signed into could be hard-deleted — fine for a real grantee's account, useless for
 *  cleaning up test data. `force` (Super Admin only) deliberately erases that account's own
 *  audit trail and uploaded documents first, then deletes it — a genuine "actually gone"
 *  escape hatch, offered in the UI only after the safe path above has already refused.
 */
export async function deleteUserAction(userId: string, force = false) {
  const session = await requireUserManager();
  if (userId === session.user.id) throw new Error("You cannot delete your own account.");

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
  if (!target) return;
  if (session.user.role === "VIC_ADMIN" && target.role !== "PARTNER_ORG") {
    throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  }
  if (force && session.user.role !== "SUPER_ADMIN") throw new Error("Forbidden: only Super Admin can force-delete an account's history.");

  try {
    await prisma.$transaction([
      ...(force
        ? [
            prisma.auditLog.deleteMany({ where: { actorId: userId } }),
            prisma.attachment.deleteMany({ where: { uploadedById: userId } }),
          ]
        : []),
      prisma.submission.updateMany({ where: { submittedById: userId }, data: { submittedById: null } }),
      prisma.organisation.updateMany({ where: { verifiedById: userId }, data: { verifiedById: null } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
  } catch {
    throw new Error(
      `${target.name} has audit history or uploaded documents on record, so the account can't be permanently deleted without losing that history. Use "Deactivate" instead to revoke access while keeping the record, or ask a Super Admin to force-delete it.`
    );
  }

  if (!force) {
    await logAudit({ actorId: session.user.id, action: "USER_DELETE", entityType: "User", entityId: userId, after: { deletedName: target.name } });
  }
  // `force` erases this user's own AuditLog rows as part of the same transaction, so a
  // USER_DELETE entry attributed to them would itself be deleted — log it as the actor
  // (the Super Admin doing the force-delete) with no further reference to the erased user.
  else {
    await logAudit({ actorId: session.user.id, action: "USER_DELETE", entityType: "User", entityId: userId, after: { deletedName: target.name, forced: true } });
  }
  revalidatePath("/app/admin/users");
}

/** Client follow-up — "we are unable to delete the test organisations and accounts." A whole
 *  organisation, hard-deleted: its submissions/attachments/programmes cascade automatically
 *  (schema-level onDelete: Cascade), but its USERS don't (organisationId is nullable/SetNull,
 *  so they'd otherwise survive as orphaned accounts) — deleted explicitly here, after clearing
 *  their own AuditLog rows for the same reason force-delete does above. Super Admin only: this
 *  has a far larger blast radius than a single user, with no per-role target restriction to fall
 *  back on.
 */
export async function deleteOrganisationAction(orgId: string) {
  const session = await requireSuperAdmin();

  const org = await prisma.organisation.findUnique({ where: { id: orgId }, select: { name: true } });
  if (!org) return;

  const orgUsers = await prisma.user.findMany({ where: { organisationId: orgId }, select: { id: true } });
  const userIds = orgUsers.map((u) => u.id);

  await prisma.$transaction([
    // Cascades the organisation's submissions, attachments and programmes (schema-level
    // onDelete: Cascade) and clears organisationId on its users (SetNull) — users are then
    // hard-deleted in the following steps, now that their own uploaded Attachments are gone.
    prisma.organisation.delete({ where: { id: orgId } }),
    prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } }),
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
  ]);

  await logAudit({ actorId: session.user.id, action: "ORG_DELETE", entityType: "Organisation", entityId: orgId, after: { deletedName: org.name, deletedUserCount: userIds.length } });
  revalidatePath("/app/admin/users");
}

/** Client follow-up — updating VIC staff email addresses (and a general "someone's email
 *  changed" capability, not a one-off script). Same per-role target restriction as the other
 *  account-management actions here. */
export async function updateUserEmailAction(userId: string, newEmail: string) {
  const session = await requireUserManager();

  const email = newEmail.trim().toLowerCase();
  if (!email || !email.includes("@")) throw new Error("A valid email address is required.");

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, email: true } });
  if (!target) return;
  if (session.user.role === "VIC_ADMIN" && target.role !== "PARTNER_ORG") {
    throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.id !== userId) throw new Error("Another account already uses that email address.");

  await prisma.user.update({ where: { id: userId }, data: { email } });
  await logAudit({ actorId: session.user.id, action: "USER_EDIT", entityType: "User", entityId: userId, before: { email: target.email }, after: { email } });
  revalidatePath("/app/admin/users");
}

/**
 * Internal, VIC/Rainmatter-side-only notes on a submission — never shown to the grantee,
 * never included in any CSV export. Any non-PARTNER_ORG role can add one; still gated on
 * canAccessOrg so a VIC Admin can't write notes on an organisation outside their thematic scope.
 */
export async function saveInternalNotesAction(orgSlug: string, submissionId: string, notes: string) {
  const session = await requireSessionOrThrow();
  if (session.user.role === "PARTNER_ORG") throw new Error("Forbidden: internal notes are not available to grantee accounts.");

  const org = await prisma.organisation.findUnique({ where: { slug: orgSlug } });
  if (!org || !canAccessOrg(session.user, org)) throw new Error("Forbidden: this organisation is outside your access scope.");

  await prisma.submission.update({ where: { id: submissionId }, data: { internalNotes: notes } });
  await logAudit({ actorId: session.user.id, organisationId: org.id, action: "DATA_EDIT", entityType: "Submission", entityId: submissionId, after: { internalNotes: "updated" } });
  revalidatePath(`/app/organisations/${orgSlug}`);
}

/** Manual trigger for the same digest the daily email cron sends — lets a Super Admin confirm
 *  delivery is actually configured correctly (right key, right domain, right recipients)
 *  without waiting for the next scheduled run. Returns the real outcome, not a blind "done". */
export async function sendReportEmailNowAction(origin: string) {
  const session = await requireSuperAdmin();
  const result = await generateAndSendReportEmail(origin);
  await logAudit({
    actorId: session.user.id,
    action: "DATA_EDIT",
    entityType: "ReportEmail",
    entityId: "manual-trigger",
    after: { sent: result.sent, submissionCount: result.submissionCount },
  });
  return result;
}

/** Client follow-up — "if a grantee loses access to their account, it would be good to have
 *  an option from our end to send them a link to reset their password." Generates a single-use,
 *  24h token and always returns the real link — even when RESEND_API_KEY isn't configured
 *  (it isn't yet, as of this writing), so the Admin can still copy/share it manually rather
 *  than being told a silent "done" that didn't actually send anything. */
export async function sendPasswordResetLinkAction(userId: string, origin: string): Promise<{ link: string; email: SendEmailResult }> {
  const session = await requireUserManager();

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true, email: true } });
  if (!target) throw new Error("Account not found.");
  if (session.user.role === "VIC_ADMIN" && target.role !== "PARTNER_ORG") {
    throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  }

  const result = await issuePasswordResetToken({ id: userId, name: target.name, email: target.email }, origin, session.user.id);
  revalidatePath("/app/admin/users");
  return result;
}
