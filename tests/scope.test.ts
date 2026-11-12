import { test } from "node:test";
import assert from "node:assert/strict";
import { orgScopeWhere, canAccessOrg, canEditOrg, canManageUsers } from "../lib/authz/scope";

type Role = "SUPER_ADMIN" | "VIC_ADMIN" | "ZBL" | "RMF" | "PARTNER_ORG";

function user(role: Role, organisationId: string | null = null) {
  return { id: "u1", role, organisationId } as Parameters<typeof canAccessOrg>[0];
}

const orgA = { id: "org-a", thematicAreas: [] as never[] };
const orgB = { id: "org-b", thematicAreas: [] as never[] };

/**
 * lib/authz/scope.ts is the single enforced chokepoint every data-access function in the
 * app goes through (PRD §14.3 — "a user should not be able to access restricted data by
 * manipulating URLs, API requests or record identifiers"). It had zero test coverage despite
 * being the one place a bug would leak one organisation's data to another — these tests exist
 * to catch exactly that class of regression, not to exercise every branch for its own sake.
 */

test("orgScopeWhere — view-all roles get an unrestricted query, PARTNER_ORG is scoped to its own org only", () => {
  assert.deepEqual(orgScopeWhere(user("SUPER_ADMIN")), {});
  assert.deepEqual(orgScopeWhere(user("VIC_ADMIN")), {});
  assert.deepEqual(orgScopeWhere(user("ZBL")), {});
  assert.deepEqual(orgScopeWhere(user("RMF")), {});
  assert.deepEqual(orgScopeWhere(user("PARTNER_ORG", "org-a")), { id: "org-a" });
});

test("orgScopeWhere — a PARTNER_ORG user with no organisationId is scoped to a query that matches nothing, not everything", () => {
  // The fallback here is "__none__", a sentinel id no real organisation can have — this is
  // the fail-closed behavior for a data-integrity bug (a PARTNER_ORG account somehow created
  // without an org). Regression target: this must NEVER silently become orgScopeWhere({}) or
  // any other query that would leak every organisation's data to an orphaned account.
  const where = orgScopeWhere(user("PARTNER_ORG", null));
  assert.notDeepEqual(where, {}, "must not resolve to an unrestricted query");
  assert.equal(where.id, "__none__");
});

test("canAccessOrg — view-all roles can access any organisation", () => {
  for (const role of ["SUPER_ADMIN", "VIC_ADMIN", "ZBL", "RMF"] as const) {
    assert.equal(canAccessOrg(user(role), orgA), true, `${role} should access org A`);
    assert.equal(canAccessOrg(user(role), orgB), true, `${role} should access org B`);
  }
});

test("canAccessOrg — PARTNER_ORG can only access its own organisation, never another's", () => {
  const partnerOfA = user("PARTNER_ORG", "org-a");
  assert.equal(canAccessOrg(partnerOfA, orgA), true);
  assert.equal(canAccessOrg(partnerOfA, orgB), false, "cross-org access must be denied — this is the actual data-leak scenario the whole chokepoint exists to prevent");
});

test("canAccessOrg — a PARTNER_ORG account with no organisationId can't access anything (fail closed)", () => {
  assert.equal(canAccessOrg(user("PARTNER_ORG", null), orgA), false);
});

test("canEditOrg — ZBL and RMF are view-only everywhere, even for data they CAN view", () => {
  assert.equal(canAccessOrg(user("ZBL"), orgA), true, "sanity check: ZBL can view org A");
  assert.equal(canEditOrg(user("ZBL"), orgA), false, "but editing must still be denied");
  assert.equal(canAccessOrg(user("RMF"), orgA), true);
  assert.equal(canEditOrg(user("RMF"), orgA), false);
});

test("canEditOrg — SUPER_ADMIN, VIC_ADMIN, and a PARTNER_ORG user on their own org can edit", () => {
  assert.equal(canEditOrg(user("SUPER_ADMIN"), orgA), true);
  assert.equal(canEditOrg(user("VIC_ADMIN"), orgA), true);
  assert.equal(canEditOrg(user("PARTNER_ORG", "org-a"), orgA), true);
});

test("canEditOrg — a PARTNER_ORG user can't edit another organisation even though EDIT_ROLES includes their role", () => {
  // The dangerous bug this guards against: a role-only check (ignoring canAccessOrg) would
  // let any PARTNER_ORG account edit ANY organisation's report, not just their own.
  assert.equal(canEditOrg(user("PARTNER_ORG", "org-a"), orgB), false);
});

test("canManageUsers — only SUPER_ADMIN and VIC_ADMIN, never a grantee or view-only reviewer", () => {
  assert.equal(canManageUsers(user("SUPER_ADMIN")), true);
  assert.equal(canManageUsers(user("VIC_ADMIN")), true);
  assert.equal(canManageUsers(user("ZBL")), false);
  assert.equal(canManageUsers(user("RMF")), false);
  assert.equal(canManageUsers(user("PARTNER_ORG", "org-a")), false);
});
