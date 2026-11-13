import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveOrgLookupStatus } from "../lib/org-lookup";

test("VERIFIED organisation — carries id and name for the create-account form", () => {
  const result = deriveOrgLookupStatus({ id: "org-1", name: "Wildlife Trust", verificationStatus: "VERIFIED", rejectionReason: null });
  assert.deepEqual(result, { kind: "verified", orgId: "org-1", orgName: "Wildlife Trust" });
});

test("PENDING organisation — no id leaked, just the name for messaging", () => {
  const result = deriveOrgLookupStatus({ id: "org-2", name: "New Org", verificationStatus: "PENDING", rejectionReason: null });
  assert.deepEqual(result, { kind: "pending", orgName: "New Org" });
});

test("REJECTED organisation — carries the reason through", () => {
  const result = deriveOrgLookupStatus({ id: "org-3", name: "Test Org", verificationStatus: "REJECTED", rejectionReason: "Duplicate of an existing organisation." });
  assert.deepEqual(result, { kind: "rejected", orgName: "Test Org", reason: "Duplicate of an existing organisation." });
});

test("REJECTED organisation with no reason recorded — reason is null, not a crash", () => {
  const result = deriveOrgLookupStatus({ id: "org-4", name: "Test Org", verificationStatus: "REJECTED", rejectionReason: null });
  assert.deepEqual(result, { kind: "rejected", orgName: "Test Org", reason: null });
});
