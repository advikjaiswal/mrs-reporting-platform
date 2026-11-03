"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg, canManageUsers } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { generateAndSendReportEmail } from "@/lib/report-email";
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
  await prisma.organisation.update({ where: { id: orgId }, data: { verified: true, verifiedAt: new Date(), verifiedById: session.user.id } });
  await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_VERIFY", entityType: "Organisation", entityId: orgId });
  revalidatePath("/app/admin/users");
}

function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "org";
}

/** Client follow-up — "how do we add an organisation while creating a temporary
 *  password? ... there is only a list I am able to select from and not add any new
 *  ones." Gives the Admin/Super Admin "Add a user" dropdown something to point at
 *  without needing a DB script. */
export async function createOrganisationAction(formData: FormData) {
  const session = await requireUserManager();

  const name = String(formData.get("name") ?? "").trim();
  const orgType = String(formData.get("orgType") ?? "").trim();
  const contactEmail = String(formData.get("contactEmail") ?? "").trim().toLowerCase();
  const contactPhone = String(formData.get("contactPhone") ?? "").trim() || null;
  const states = String(formData.get("states") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name || !orgType || !contactEmail) throw new Error("Organisation name, type, and contact email are required.");

  const base = slugify(name);
  let slug = base;
  let suffix = 2;
  while (await prisma.organisation.findUnique({ where: { slug } })) {
    slug = `${base}-${suffix++}`;
  }

  const org = await prisma.organisation.create({ data: { name, slug, orgType, contactEmail, contactPhone, states } });
  await logAudit({ actorId: session.user.id, organisationId: org.id, action: "ORG_CREATE", entityType: "Organisation", entityId: org.id, after: { name, slug } });
  revalidatePath("/app/admin/users");
}

/** Client follow-up — "can you add an option to delete a user from the list?" A true hard
 *  delete, not a second deactivate. Submission/Organisation-verification attribution (both
 *  optional foreign keys) is cleared first so those records survive; AuditLog.actorId and
 *  Attachment.uploadedById are deliberately required, non-nullable foreign keys (the audit
 *  trail, PRD §13, must stay intact even after an account is gone) — so an account with any
 *  real history (a login, an upload) can't be hard-deleted, and that's surfaced as a clear
 *  message pointing at Deactivate instead, rather than a raw database error.
 */
export async function deleteUserAction(userId: string) {
  const session = await requireUserManager();
  if (userId === session.user.id) throw new Error("You cannot delete your own account.");

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
  if (!target) return;
  if (session.user.role === "VIC_ADMIN" && target.role !== "PARTNER_ORG") {
    throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  }

  try {
    await prisma.$transaction([
      prisma.submission.updateMany({ where: { submittedById: userId }, data: { submittedById: null } }),
      prisma.organisation.updateMany({ where: { verifiedById: userId }, data: { verifiedById: null } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
  } catch {
    throw new Error(
      `${target.name} has audit history or uploaded documents on record, so the account can't be permanently deleted without losing that history. Use "Deactivate" instead to revoke access while keeping the record.`
    );
  }

  await logAudit({ actorId: session.user.id, action: "USER_DELETE", entityType: "User", entityId: userId, after: { deletedName: target.name } });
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
