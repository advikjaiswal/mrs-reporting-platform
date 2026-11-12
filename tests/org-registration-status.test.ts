import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveRegistrationStatusView } from "../lib/org-registration-status";

test("no organisation found for the token — not_found, not a crash", () => {
  assert.deepEqual(deriveRegistrationStatusView(null), { kind: "not_found" });
});

test("PENDING organisation", () => {
  const result = deriveRegistrationStatusView({ name: "Wildlife Trust", verificationStatus: "PENDING", rejectionReason: null });
  assert.deepEqual(result, { kind: "pending", orgName: "Wildlife Trust" });
});

test("VERIFIED organisation — carries the name through for the create-account form, not the reason", () => {
  const result = deriveRegistrationStatusView({ name: "Wildlife Trust", verificationStatus: "VERIFIED", rejectionReason: null });
  assert.deepEqual(result, { kind: "verified", orgName: "Wildlife Trust" });
});

test("REJECTED organisation — carries the reason through", () => {
  const result = deriveRegistrationStatusView({ name: "Wildlife Trust", verificationStatus: "REJECTED", rejectionReason: "Duplicate of an existing organisation." });
  assert.deepEqual(result, { kind: "rejected", orgName: "Wildlife Trust", reason: "Duplicate of an existing organisation." });
});

test("REJECTED organisation with no reason recorded — reason is null, not a crash or stale value", () => {
  const result = deriveRegistrationStatusView({ name: "Wildlife Trust", verificationStatus: "REJECTED", rejectionReason: null });
  assert.deepEqual(result, { kind: "rejected", orgName: "Wildlife Trust", reason: null });
});
