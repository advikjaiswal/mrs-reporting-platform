"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg, canManageUsers } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { generateAndSendReportEmail } from "@/lib/report-email";
import type { SendEmailResult, SendReportEmailResult } from "@/lib/email";
import { issuePasswordResetToken } from "@/lib/password-reset";
import { uniqueOrgSlug } from "@/lib/org-slug";
import type { Role } from "@prisma/client";

/**
 * /review finding, client follow-up round 3 — every action below used to throw a plain
 * `Error` with a message meant for the end user to read. Next.js redacts a thrown Server
 * Action error's real message in PRODUCTION BUILDS ONLY (a deliberate security measure, to
 * stop stack traces/internal details leaking to the browser) — replacing it with a generic,
 * digest-only message. In local dev the real message shows through, which is exactly why
 * this looked fine every time it was tested and wasn't: the client's "Minified React error
 * #441" on delete was this exact redaction, not a crash in the delete logic itself. Every
 * action here now RETURNS `{error}` instead of throwing, the same safe pattern already used
 * correctly elsewhere in this app (registerOrganisationAction, requestPasswordResetAction,
 * changePasswordAction) — the message is just data now, never swallowed by the framework.
 * The two auth-check helpers below still throw; that's fine, they're a last-resort guard
 * behind UI that already hides the triggering button for the wrong role, and every caller
 * wraps its own body in try/catch so nothing from these can reach the browser unredacted.
 */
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

/** Client follow-up (2026-11-17) — funding-agency orgs/accounts (RMF, ZBL, future grant
 *  agencies) must be "visible and accessible exclusively to the Super Admin," same as a
 *  VIC_ADMIN's own account already is. The admin page hides them from a VIC_ADMIN's view, but
 *  that's UI only — this is the actual enforcement, checked on every action that touches a
 *  user or org a VIC_ADMIN didn't create themselves, so a direct action call (devtools, a
 *  forged request) can't reach a funding agency's account/org either. Super Admin is
 *  unaffected (this is a no-op for them). */
function assertVicAdminMayManageUser(sessionRole: Role, target: { role: Role; organisation: { isFundingAgency: boolean } | null }) {
  if (sessionRole !== "VIC_ADMIN") return;
  if (target.role !== "PARTNER_ORG") throw new Error("Forbidden: Admins can only manage Partner Organisation accounts.");
  if (target.organisation?.isFundingAgency) throw new Error("Forbidden: this account is managed by Super Admin only.");
}

function assertVicAdminMayManageOrg(sessionRole: Role, org: { isFundingAgency: boolean }) {
  if (sessionRole === "VIC_ADMIN" && org.isFundingAgency) {
    throw new Error("Forbidden: this organisation is managed by Super Admin only.");
  }
}

export async function createUserAction(_prevState: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();

    const email = String(formData.get("email")).trim().toLowerCase();
    const name = String(formData.get("name")).trim();
    const role = String(formData.get("role")) as Role;
    const organisationId = formData.get("organisationId") ? String(formData.get("organisationId")) : null;
    const password = String(formData.get("password"));

    if (!email || !name || !role || !password) return { error: "Missing required fields." };
    if (role === "PARTNER_ORG" && !organisationId) return { error: "Partner Organisation users must be linked to an organisation." };
    // A VIC Admin (not Super Admin) may only ever create grantee accounts — never another
    // Admin, Super Admin, or reviewer-tier account.
    if (session.user.role === "VIC_ADMIN" && role !== "PARTNER_ORG") return { error: "Forbidden: Admins can only create Partner Organisation accounts." };
    if (session.user.role === "VIC_ADMIN" && organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: organisationId }, select: { isFundingAgency: true } });
      if (org?.isFundingAgency) return { error: "Forbidden: accounts for this organisation are managed by Super Admin only." };
    }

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
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't create the account." };
  }
}

export async function toggleUserActiveAction(userId: string, active: boolean): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    // A VIC Admin may only deactivate/reactivate grantee accounts, never another Admin,
    // Super Admin, a reviewer-tier account, or a funding-agency account (RMF/ZBL).
    if (session.user.role === "VIC_ADMIN") {
      const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, organisation: { select: { isFundingAgency: true } } } });
      if (!target) return { error: "Account not found." };
      assertVicAdminMayManageUser(session.user.role, target);
    }
    await prisma.user.update({ where: { id: userId }, data: { active } });
    await logAudit({ actorId: session.user.id, action: "USER_DEACTIVATE", entityType: "User", entityId: userId, after: { active } });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't update this account." };
  }
}

export async function verifyOrgAction(orgId: string): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    const org = await prisma.organisation.findUnique({ where: { id: orgId }, select: { isFundingAgency: true } });
    if (!org) return { error: "Organisation not found." };
    assertVicAdminMayManageOrg(session.user.role, org);
    // Works from PENDING or REJECTED — an admin can change their mind later without a
    // separate "un-reject" action; clearing rejectionReason so a later rejection (if it ever
    // happens again) doesn't show a stale reason from last time.
    await prisma.organisation.update({
      where: { id: orgId },
      data: { verificationStatus: "VERIFIED", rejectionReason: null, verifiedAt: new Date(), verifiedById: session.user.id },
    });
    await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_VERIFY", entityType: "Organisation", entityId: orgId });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't verify this organisation." };
  }
}

/** Client follow-up — organisation self-registration + approval workflow's reject path.
 *  Same manage-users gate as every other admin action here. No "un-reject" — verifyOrgAction
 *  itself already works from REJECTED, so approving later is just clicking Verify. */
export async function rejectOrgAction(orgId: string, reason: string): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    const trimmedReason = reason.trim();
    if (!trimmedReason) return { error: "A reason is required so the organisation knows what to fix." };
    const org = await prisma.organisation.findUnique({ where: { id: orgId }, select: { isFundingAgency: true } });
    if (!org) return { error: "Organisation not found." };
    assertVicAdminMayManageOrg(session.user.role, org);

    await prisma.organisation.update({
      where: { id: orgId },
      data: { verificationStatus: "REJECTED", rejectionReason: trimmedReason },
    });
    await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_REJECT", entityType: "Organisation", entityId: orgId, after: { reason: trimmedReason } });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't reject this organisation." };
  }
}

function readOrgFields(formData: FormData): { name: string; orgType: string; contactEmail: string | null; contactPhone: string | null; states: string[]; parentOrganisationId: string | null; isFundingAgency: boolean } {
  return {
    name: String(formData.get("name") ?? "").trim(),
    orgType: String(formData.get("orgType") ?? "").trim(),
    // Client follow-up — "not every organisation might have a contact email/number, can you
    // make it optional?" Both are nullable; only name and type are required.
    contactEmail: String(formData.get("contactEmail") ?? "").trim().toLowerCase() || null,
    contactPhone: String(formData.get("contactPhone") ?? "").trim() || null,
    states: String(formData.get("states") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    // Org hierarchy (2026-11-16 client follow-up) — "VIC -> RMF -> 60 partners" vs "VIC ->
    // Direct Grantees." Empty/"—" means a direct grantee, same as every org before this.
    parentOrganisationId: String(formData.get("parentOrganisationId") ?? "").trim() || null,
    // Client follow-up (2026-11-17) — funding agency (RMF, ZBL, future grant agencies), hidden
    // from VIC_ADMIN entirely. The caller re-checks isSuperAdmin before honoring this (below) —
    // this raw read is never trusted on its own, since the field doesn't even render for a
    // VIC_ADMIN but a forged request could still send it.
    isFundingAgency: formData.get("isFundingAgency") === "on",
  };
}

/** Client follow-up — "how do we add an organisation while creating a temporary
 *  password? ... there is only a list I am able to select from and not add any new
 *  ones." Gives the Admin/Super Admin "Add a user" dropdown something to point at
 *  without needing a DB script. */
export async function createOrganisationAction(_prevState: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    const { name, orgType, contactEmail, contactPhone, states, parentOrganisationId, isFundingAgency } = readOrgFields(formData);
    if (!name || !orgType) return { error: "Organisation name and type are required." };
    // Only Super Admin can mark an org as a funding agency (RMF, ZBL, etc.) — silently ignored
    // rather than erroring for a VIC_ADMIN, since the checkbox doesn't render for them at all;
    // this only matters against a forged request.
    const fundingAgency = session.user.role === "SUPER_ADMIN" && isFundingAgency;

    const slug = await uniqueOrgSlug(name);
    const org = await prisma.organisation.create({ data: { name, slug, orgType, contactEmail, contactPhone, states, parentOrganisationId, isFundingAgency: fundingAgency } });
    await logAudit({ actorId: session.user.id, organisationId: org.id, action: "ORG_CREATE", entityType: "Organisation", entityId: org.id, after: { name, slug, parentOrganisationId, isFundingAgency: fundingAgency } });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't create the organisation." };
  }
}

/** Client follow-up — "we should have the ability to edit organizational profiles." Same
 *  fields as createOrganisationAction, same manage-users gate. Deliberately does NOT touch
 *  verificationStatus — editing profile details is a separate concern from verification, and
 *  shouldn't silently re-pend an already-verified org. Slug is also left untouched (changing
 *  it would break the org's existing URLs/links), even if the name changes. */
export async function editOrganisationAction(orgId: string, _prevState: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    const { name, orgType, contactEmail, contactPhone, states, parentOrganisationId, isFundingAgency } = readOrgFields(formData);
    if (!name || !orgType) return { error: "Organisation name and type are required." };
    if (parentOrganisationId === orgId) return { error: "An organisation can't be its own parent." };

    const before = await prisma.organisation.findUnique({ where: { id: orgId }, select: { name: true, orgType: true, contactEmail: true, contactPhone: true, states: true, parentOrganisationId: true, isFundingAgency: true } });
    if (!before) return { error: "Organisation not found." };
    assertVicAdminMayManageOrg(session.user.role, before);
    // Same rule as create — a VIC_ADMIN can't flip an org's funding-agency flag either way.
    const fundingAgency = session.user.role === "SUPER_ADMIN" ? isFundingAgency : before.isFundingAgency;

    await prisma.organisation.update({ where: { id: orgId }, data: { name, orgType, contactEmail, contactPhone, states, parentOrganisationId, isFundingAgency: fundingAgency } });
    await logAudit({ actorId: session.user.id, organisationId: orgId, action: "ORG_EDIT", entityType: "Organisation", entityId: orgId, before, after: { name, orgType, contactEmail, contactPhone, states, parentOrganisationId, isFundingAgency: fundingAgency } });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't update this organisation." };
  }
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
export async function deleteUserAction(userId: string, force = false): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();
    if (userId === session.user.id) return { error: "You cannot delete your own account." };

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true, organisation: { select: { isFundingAgency: true } } } });
    if (!target) return {};
    assertVicAdminMayManageUser(session.user.role, target);
    if (force && session.user.role !== "SUPER_ADMIN") return { error: "Forbidden: only Super Admin can force-delete an account's history." };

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
      return {
        error: `${target.name} has audit history or uploaded documents on record, so the account can't be permanently deleted without losing that history. Use "Deactivate" instead to revoke access while keeping the record, or ask a Super Admin to force-delete it.`,
      };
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
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't delete this account." };
  }
}

/** Client follow-up — "we are unable to delete the test organisations and accounts," and
 *  (round 3) "I tested this using an organization named ABC, and I am currently unable to
 *  delete it." The real cause there was two-fold: the redacted-error-message bug this file's
 *  top comment explains, AND this being Super-Admin-only while VIC's actual day-to-day admin
 *  accounts are VIC_ADMIN — which can't see the Delete button at all, indistinguishable from
 *  "delete is broken" from where they sit. Opened to the same canManageUsers gate every other
 *  org-management action here already uses (create/verify/reject), since VIC_ADMIN already has
 *  equivalent-or-greater reach via those.
 *
 *  Whole organisation, hard-deleted: its submissions/attachments/programmes cascade
 *  automatically (schema-level onDelete: Cascade), but its USERS don't (organisationId is
 *  nullable/SetNull, so they'd otherwise survive as orphaned accounts) — deleted explicitly
 *  here, after clearing their own AuditLog rows for the same reason force-delete does above.
 */
export async function deleteOrganisationAction(orgId: string): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();

    const org = await prisma.organisation.findUnique({ where: { id: orgId }, select: { name: true, isFundingAgency: true } });
    if (!org) return {};
    assertVicAdminMayManageOrg(session.user.role, org);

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
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't delete this organisation — it may still have related records that can't be removed automatically." };
  }
}

/** Client follow-up — updating VIC staff email addresses (and a general "someone's email
 *  changed" capability, not a one-off script). Same per-role target restriction as the other
 *  account-management actions here. */
export async function updateUserEmailAction(userId: string, newEmail: string): Promise<{ error?: string }> {
  try {
    const session = await requireUserManager();

    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) return { error: "A valid email address is required." };

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, email: true, organisation: { select: { isFundingAgency: true } } } });
    if (!target) return { error: "Account not found." };
    assertVicAdminMayManageUser(session.user.role, target);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== userId) return { error: "Another account already uses that email address." };

    await prisma.user.update({ where: { id: userId }, data: { email } });
    await logAudit({ actorId: session.user.id, action: "USER_EDIT", entityType: "User", entityId: userId, before: { email: target.email }, after: { email } });
    revalidatePath("/app/admin/users");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't update this email address." };
  }
}

/**
 * Internal, VIC/Rainmatter-side-only notes on a submission — never shown to the grantee,
 * never included in any CSV export. Any non-PARTNER_ORG role can add one; still gated on
 * canAccessOrg so a VIC Admin can't write notes on an organisation outside their thematic scope.
 */
export async function saveInternalNotesAction(orgSlug: string, submissionId: string, notes: string): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    if (session.user.role === "PARTNER_ORG") return { error: "Forbidden: internal notes are not available to grantee accounts." };

    const org = await prisma.organisation.findUnique({ where: { slug: orgSlug } });
    if (!org || !canAccessOrg(session.user, org)) return { error: "Forbidden: this organisation is outside your access scope." };

    await prisma.submission.update({ where: { id: submissionId }, data: { internalNotes: notes } });
    await logAudit({ actorId: session.user.id, organisationId: org.id, action: "DATA_EDIT", entityType: "Submission", entityId: submissionId, after: { internalNotes: "updated" } });
    revalidatePath(`/app/organisations/${orgSlug}`);
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't save this note." };
  }
}

/** Manual trigger for the same digest the daily email cron sends — lets a Super Admin confirm
 *  delivery is actually configured correctly (right key, right domain, right recipients)
 *  without waiting for the next scheduled run. Returns the real outcome, not a blind "done". */
export async function sendReportEmailNowAction(origin: string): Promise<SendReportEmailResult & { submissionCount: number }> {
  try {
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
  } catch (e) {
    return { sent: false, reason: e instanceof Error ? e.message : "Couldn't send the report email.", submissionCount: 0 };
  }
}

/** Client follow-up — "if a grantee loses access to their account, it would be good to have
 *  an option from our end to send them a link to reset their password." Generates a single-use,
 *  24h token and always returns the real link — even when RESEND_API_KEY isn't configured
 *  (it isn't yet, as of this writing), so the Admin can still copy/share it manually rather
 *  than being told a silent "done" that didn't actually send anything. */
export async function sendPasswordResetLinkAction(userId: string, origin: string): Promise<{ error?: string; link?: string; email?: SendEmailResult; invalidatedPriorLink?: boolean }> {
  try {
    const session = await requireUserManager();

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, name: true, email: true, organisation: { select: { isFundingAgency: true } } } });
    if (!target) return { error: "Account not found." };
    assertVicAdminMayManageUser(session.user.role, target);

    const result = await issuePasswordResetToken({ id: userId, name: target.name, email: target.email }, origin, session.user.id);
    revalidatePath("/app/admin/users");
    return result;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't generate a reset link." };
  }
}
