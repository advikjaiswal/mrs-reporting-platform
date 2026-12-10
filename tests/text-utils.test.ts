import assert from "node:assert/strict";
import { test } from "node:test";
import { isAuthFailureMessage } from "../lib/text-utils";

test("client-reported bug fix (2026-12-09/10) — isAuthFailureMessage recognizes every real failure string this app produces for an expired/deactivated session", () => {
  assert.ok(isAuthFailureMessage("Not authenticated"));
  assert.ok(isAuthFailureMessage("Your account has been deactivated. Contact your administrator."));
  assert.ok(isAuthFailureMessage("An unexpected response was received from the server."));
  assert.ok(isAuthFailureMessage("Failed to fetch"));
  assert.ok(isAuthFailureMessage("NetworkError when attempting to fetch resource."));
});

test("isAuthFailureMessage does not misclassify an ordinary validation/db error as a session failure", () => {
  assert.ok(!isAuthFailureMessage("Organisation not found."));
  assert.ok(!isAuthFailureMessage("This report has been fully locked by a Super Admin and cannot be edited."));
  assert.ok(!isAuthFailureMessage("Upload failed — try again."));
});
