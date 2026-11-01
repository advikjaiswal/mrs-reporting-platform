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

/** Prisma `where` fragment that scopes an Organisation query to what this user may see. */
export function orgScopeWhere(user: AppUser): Prisma.OrganisationWhereInput {
  switch (user.role) {
    case "SUPER_ADMIN":
    case "ZBL":
    case "RMF":
      return {};
    case "VIC_ADMIN":
      return { thematicAreas: { hasSome: user.thematicAreas } };
    case "PARTNER_ORG":
      return { id: user.organisationId ?? "__none__" };
  }
}

/** Can this user view a specific organisation's data (dashboards, submissions, documents)? */
export function canAccessOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[] }): boolean {
  switch (user.role) {
    case "SUPER_ADMIN":
    case "ZBL":
    case "RMF":
      return true;
    case "VIC_ADMIN":
      return org.thematicAreas.some((t) => user.thematicAreas.includes(t));
    case "PARTNER_ORG":
      return user.organisationId === org.id;
  }
}

/** Can this user edit (submit/answer/upload for) a specific organisation's data? */
export function canEditOrg(user: AppUser, org: { id: string; thematicAreas: ThematicArea[] }): boolean {
  if (!EDIT_ROLES.includes(user.role)) return false; // ZBL/RMF are view-only everywhere, per PRD §4.3/§4.4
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
 * User profile management #1 — can this user create/edit/deactivate PARTNER_ORG accounts
 * within `orgId`? Super Admin retains overall control everywhere; an org-admin-flagged
 * PARTNER_ORG user may only manage accounts within their OWN organisation, never another.
 */
export function canManageOrgUsers(user: AppUser, orgId: string): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  return user.role === "PARTNER_ORG" && user.isOrgAdmin && user.organisationId === orgId;
}
