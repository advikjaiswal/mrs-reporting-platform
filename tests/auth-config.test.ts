import assert from "node:assert/strict";
import { test } from "node:test";
import { authConfig } from "../auth.config";

function req(pathname: string, headers: Record<string, string> = {}) {
  return {
    nextUrl: { pathname },
    headers: { get: (k: string) => headers[k.toLowerCase()] ?? null },
  } as never;
}

test("client-reported bug fix (2026-12-09/10) — a Server Action request (tagged with the next-action header) is let through regardless of session state, so an expired session fails gracefully inside the action instead of crashing on a middleware redirect", () => {
  const authorized = authConfig.callbacks.authorized;
  assert.equal(authorized({ auth: null, request: req("/app/report/some-org", { "next-action": "abc123" }) }), true);
  assert.equal(authorized({ auth: null as never, request: req("/app/admin/users", { "next-action": "abc123" }) }), true);
});

test("an ordinary page navigation (no next-action header) is still gated exactly as before — logged-out users are denied under /app", () => {
  const authorized = authConfig.callbacks.authorized;
  assert.equal(authorized({ auth: null, request: req("/app/portfolio") }), false);
  assert.equal(authorized({ auth: null, request: req("/app/report/some-org") }), false);
});

test("role-gated admin paths are still enforced for page navigation", () => {
  const authorized = authConfig.callbacks.authorized;
  const partnerOrgAuth = { user: { role: "PARTNER_ORG" } } as never;
  const vicAdminAuth = { user: { role: "VIC_ADMIN" } } as never;
  assert.equal(authorized({ auth: partnerOrgAuth, request: req("/app/admin/users") }), false);
  assert.equal(authorized({ auth: vicAdminAuth, request: req("/app/admin/users") }), true);
  assert.equal(authorized({ auth: vicAdminAuth, request: req("/app/admin/forms") }), false, "Form Builder stays Super-Admin-only");
});

test("pages outside /app are unaffected (always authorized, with or without a next-action header)", () => {
  const authorized = authConfig.callbacks.authorized;
  assert.equal(authorized({ auth: null, request: req("/login") }), true);
  assert.equal(authorized({ auth: null, request: req("/register") }), true);
});
