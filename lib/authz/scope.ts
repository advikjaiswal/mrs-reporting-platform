import type { Prisma, Role, ThematicArea } from "@prisma/client";
import type { Session } from "next-auth";

/**
 * The enforced authorization chokepoint (PRD §14.3 — "access must be
 * enforced at the application/data level, not merely the UI; a user should
 * not be able to access restricted data by manipulating URLs, API requests
 * or record identifiers"). Every data-access function in lib/data/* goes
 * through one of these rather than rolling its own role check, so there is
 * exactly one place that encodes "who can see/touch what."
 */

export type AppUser = Session["user"];

const EDIT_ROLES: Role[] = ["SUPER_ADMIN", "VIC_ADMIN", "PARTNER_ORG"];
const VIEW_ONLY_ROLES: Role[] = ["ZBL", "RMF"];

export function assertRole(user: AppUser, allowed: Role[]) {
  if (!allowed.includes(user.role)) {
    throw new Error(`Forbidden: role ${user.role} is not permitted to perform this action.`);
  }
}

/**
 * Review item #2 — "All employees of VIC should have access to all the organisations. This
 * thematic classification can be taken out completely as we handle organisations from
 * different thematic areas at once." VIC_ADMIN is therefore scoped identically to SUPER_ADMIN/
 * ZBL/RMF here — view-all. `User.thematicAreas` stays in the schema (harmless, unused) rather
 * than a migration to drop it; nothing reads it for access control anymore.
 */

/**
 * Org hierarchy (WhatsApp client follow-up, 2026-11-16) — "VIC -> RMF -> 60 partners" vs
 * "VIC -> Direct Grantees": a master org's own account can VIEW its direct children's data
 * alongside its own, but editing stays strictly confined to the org the account actually
 * belongs to — a master never gets write access to a partner's own report just by being
 * upstream of it. One level deep (child, not grandchild), matching the hierarchy as described;
 * nothing today needs more than two levels under VIC.
 */
function isOwnOrDirectChildOrg(user: AppUser, org: { id: string; parentOrganisationId?: string | null }): boolean {
  if (user.organisationId === org.id) return true;
  return Boolean(user.organisationId) && org.parentOrganisationId === user.organisationId;
}

/** Prisma `where` fragment that scopes an Organisation query to what this user may see. */
export function orgScopeWhere(user: AppUser): Prisma.OrganisationWhereInput {
  switch (user.role) {
    case "SUPER_ADMIN":
    case "VIC_ADMIN":
    case "ZBL":
    case "RMF":
      return {};
    case "PARTNER_ORG":
      if (!user.organisationId) return { id: "__none__" };
      return { OR: [{ id: user.organisationId }, { parentOrganisationId: user.organisationId }] };
  }
}

/** Can this user view a specific organisation's data (dashboards, submissions, documents)? */
export function canAccessOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[]; parentOrganisationId?: string | null }): boolean {
  switch (user.role) {
    case "SUPER_ADMIN":
    case "VIC_ADMIN":
    case "ZBL":
    case "RMF":
      return true;
    case "PARTNER_ORG":
      return isOwnOrDirectChildOrg(user, org);
  }
}

/** Can this user edit (submit/answer/upload for) a specific organisation's data? Deliberately
 *  narrower than canAccessOrg for PARTNER_ORG — a master org's children are visible, never editable. */
export function canEditOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[] }): boolean {
  if (!EDIT_ROLES.includes(user.role)) return false; // ZBL/RMF are view-only everywhere, per PRD §4.3/§4.4
  if (user.role === "PARTNER_ORG") return user.organisationId === org.id;
  return canAccessOrg(user, org);
}

export function assertCanAccessOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[] }) {
  if (!canAccessOrg(user, org)) throw new Error("Forbidden: this organisation is outside your access scope.");
}

export function assertCanEditOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[] }) {
  if (!canEditOrg(user, org)) throw new Error("Forbidden: this organisation is outside your edit scope.");
}

export function isViewOnly(user: AppUser): boolean {
  return VIEW_ONLY_ROLES.includes(user.role);
}

export function isSuperAdmin(user: AppUser): boolean {
  return user.role === "SUPER_ADMIN";
}

/**
 * Review item #7 — "You have incorporated administrative access to partner organisations and
 * not the admins. Please change it to admin and super admin only." User/account administration
 * is VIC_ADMIN ("Admin") and SUPER_ADMIN only — Partner Org accounts never get this, regardless
 * of any flag. (Supersedes the earlier org-self-service "Team" feature, removed.)
 */
export function canManageUsers(user: AppUser): boolean {
  return user.role === "SUPER_ADMIN" || user.role === "VIC_ADMIN";
}
