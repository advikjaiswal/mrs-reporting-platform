# Security Review Handoff

For whoever is doing an independent security pass on this codebase. Short on purpose —
this is a map of where to look, not a transcript of every commit.

## What this app is

Grant-reporting SaaS for Rainmatter Foundation / VIC and their CSR grantee
organisations. Next.js 16 (App Router) + Prisma 7 on Neon Postgres + Auth.js v5
(Credentials, JWT sessions) + Vercel Blob, deployed on Vercel. Production:
https://ia.vic.org.in. Full architecture/RBAC model is in `CLAUDE.md` at the repo
root — read that first, it's the real source of truth, not this doc.

## Correction on tooling

CodeRabbit was **not** actually used on this repo — that was a miscommunication on my
end, apologies for the confusion. What was actually run, every round, was Claude Code's
own review tooling: a structured diff/codebase review pass (bugs, auth bypasses, logic
errors) plus a separate root-cause debugging pass for anything reported as broken in
production. Log of those below so you're not starting from zero.

## Review log (condensed, most recent first)

| When | Scope | What it found / fixed |
|---|---|---|
| 2026-11-15 | Full-codebase correctness audit | 19 bugs across data layer + dashboards (wrong status labels feeding KPIs, MCA completion checked against wrong schema version, stale-closure bug in repeatable-table uploads that could resurrect a deleted row, an RBAC-bypass edge case for an orphaned Partner Org account, a comparison-mode filter bypass). Commit `d143003`. |
| 2026-11-15 | Security-focused pass | Closed a cross-tenant IDOR (one org could reach another's report by ID), made the cron auth check fail-closed instead of fail-open, real content-sniffing on file uploads (was extension-only), rate-limit key was reading the spoofable `x-forwarded-for` header instead of Cloudflare's `cf-connecting-ip`. Commits `eefc498`, `98df264`, `2372381`. |
| 2026-11-14 | Session/auth pass | Deactivating a user didn't revoke their still-valid JWT (they stayed logged in), fixed a login redirect loop for that same case, added login brute-force rate limiting, fixed a regression where Server Action errors were silently redacted in production (`Minified React error #441` — Next.js strips thrown error messages in prod builds; fix was converting throws to typed `{error}` returns everywhere). |
| 2026-11-12 | `/investigate` on a live incident | Found and fixed a non-atomic form-schema publish (a dropped connection mid-publish could leave the live form broken for every grantee), an audit-log throw that made a genuinely successful submission look like a failure to the end user, and a login-lockout race (concurrent wrong-password attempts under-counted). |
| 2026-11-12 | Data-exposure finding | The daily backup cron endpoint was echoing its own backup file's URL in the JSON response — since the Blob store is public-access (see Known Gaps below), that leaked a direct link to a full data dump to anyone who ever saw that response. Fixed: URL no longer returned, random suffix forced on the upload, 30-day auto-deletion added. |
| 2026-11 (self-reg round) | Review of the self-registration / forgot-password diff before shipping | Zero rate limiting on two new public endpoints (fixed), a timing oracle in forgot-password that let you tell real emails from fake ones by response latency (fixed — moved off the response path), a race condition letting two concurrent signups with the same email both pass the uniqueness check (fixed via catching the DB's own unique-constraint violation). |
| 2026-11-29 (today) | Funding-agency data exposure | Public signup page and admin dropdowns were leaking two intermediary orgs (RMF, ZBL — meant to be Super-Admin-only) into lists visible to grantees and VIC_ADMIN accounts. Fixed and verified live against production. Commit `9b4216c`. |

Full detail on any of these is in the commit messages themselves — they're written as
the actual incident/fix writeup, not conventional-commit one-liners. `git log -p <hash>`
on any row above gets the full story.

## Known, accepted gaps (not bugs — already flagged to the client, not hidden)

- **Vercel Blob store is public-access**, not private. The app never links to a raw blob
  URL directly (everything goes through `/api/attachments/[id]`, which re-checks RBAC),
  but a leaked raw URL would still work. Fixing this needs a new private store + a
  migration of every stored URL — not done yet.
- **No CSP header, no migrations folder** (`prisma db push`, not `prisma migrate`), **no
  CI.** Solo-dev project, verification has been live/manual each round.
- **Daily backup is a JSON snapshot**, not a real Postgres dump — excludes password
  hashes and reset tokens on purpose.
- **Self-registration has no email-ownership verification** — anyone can create a
  `PARTNER_ORG` account against any *verified* org with any email address they type in.
  Same trust level as an admin creating an account today, just self-service. Documented
  tradeoff, not an oversight — see `CLAUDE.md`'s sign-up section for the reasoning.
- **Email delivery is currently blocked** on the client's own DNS (a DKIM record for
  `vic.org.in` that's still misconfigured) — unrelated to this app's code, that's the one
  open item you're already chasing with Advik separately.

## Dependency audit (`npm audit`, as of today)

11 known advisories (4 moderate, 7 high), all in **tooling/build dependencies**, none in
code that runs in production requests:
- `prisma` / `@prisma/config` (high, via `effect`) — Prisma CLI/config tooling, not the
  runtime query engine.
- `@vercel/blob` / `@vercel/oidc` / `@vercel/cli-config` (high, via `zod`) — Vercel CLI
  tooling, not the deployed app bundle.
- `exceljs` (moderate, via `uuid`) — used for the XLSX export feature.
- `next` (moderate) — worth checking against the currently installed version for which
  specific advisory applies before assuming severity.

Worth a `npm audit fix` pass and a look at whether any of these are actually reachable
from a request path (most aren't — they're dev/build-time only), but flagging rather than
asserting that for you to confirm independently.

## Vulnerability checklist — specific things to verify, not a full read-through

No PRs exist to review — this repo had no hosted remote until this handoff, so every
change below landed as a commit directly on `main`. Use `git show <hash>` or
`git log -p <hash>` to see the actual diff for any row. You should only need to look at
the files named, not the surrounding codebase.

| # | Vulnerability class | Where to check | Fixed in | What to verify |
|---|---|---|---|---|
| 1 | **Cross-tenant IDOR** — one org reading another org's report/data by guessing an ID | `lib/authz/scope.ts` (`canAccessOrg`/`canEditOrg`/`orgScopeWhere`, lines 46–86) — this is the ONE chokepoint every data-access function is supposed to call through | `eefc498` | Pick 2–3 data-fetching functions under `lib/data/*` and confirm each one actually calls `assertCanAccessOrg`/`orgScopeWhere` rather than querying Prisma directly with no scope filter. |
| 2 | **IDOR on file downloads** — fetching another org's uploaded document by Attachment ID | `app/api/attachments/[id]/route.ts:13-38` | eefc498-era | Line 26 is the whole check: `canAccessOrg(session.user, attachment.organisation)`. Confirm this line can't be reached without a valid session (lines 17-22) and that `attachment.organisation` is always the real owning org, not attacker-supplied. |
| 3 | **Privilege escalation in admin actions** — a `VIC_ADMIN` reaching `SUPER_ADMIN`-only operations | `app/app/admin/actions.ts` — every exported action calls `requireUserManager()` (line 30) or `requireSuperAdmin()` (line 36) first | `9052ed2`, `02bbc33` | Confirm `deleteOrganisationAction`, `createOrganisationAction`, `editOrganisationAction`, `deleteUserAction`, `toggleUserActiveAction` all gate on `requireUserManager()`/`canManageUsers()` (scope.ts:102), and that only `sendReportEmailNowAction` (line 396) requires the stricter `requireSuperAdmin()`. A `VIC_ADMIN` session hitting any of the others directly (not through the UI) should get `{error:"Forbidden..."}`, never succeed. |
| 4 | **Funding-agency (RMF/ZBL) data leak** — intermediary orgs meant to be Super-Admin-only, exposed to grantees/VIC_ADMIN | `app/app/admin/actions.ts:49-56` (`assertVicAdminMayManageUser`/`assertVicAdminMayManageOrg`), `app/signup/user/actions.ts:40-46`, `app/signup/user/page.tsx:16` | `9b4216c` | As a `VIC_ADMIN` test account, confirm RMF/ZBL orgs/users are invisible everywhere on `/app/admin/users`. As an unauthenticated visitor, confirm `/signup/user`'s dropdown never lists a funding agency, and that POSTing `createUserProfileAction` with a funding agency's `organisationId` directly still returns the generic "couldn't be found" error (line 46) rather than succeeding or confirming the org exists. |
| 5 | **Rate-limit bypass via spoofed IP** — `x-forwarded-for` is attacker-controlled; the app sits behind Cloudflare | `lib/rate-limit.ts:23-25` (`getClientIp`) | `2372381` | Confirm every caller (`/login`, `/register`, `/signup/user`, `/forgot-password`) uses `getClientIp()` and not a raw header read. Known residual gap documented in the code comment (lines 15-21): the raw `*.vercel.app` domain bypasses Cloudflare entirely and can forge `cf-connecting-ip` directly — worth deciding whether to block/redirect that domain. |
| 6 | **Rate limiting fails open** — a DB hiccup silently removes the throttle | `lib/rate-limit.ts:39-59` (`checkRateLimit`), `catch` block at line 53 returns `true` | deliberate design, not a bug | Confirm this tradeoff (availability over strictness) is one you're comfortable with for public, unauthenticated endpoints (`/register`, `/signup/user`, `/forgot-password`) — it's a judgment call, not something to just approve silently. |
| 7 | **Cron endpoint auth bypass** — `/api/cron/backup` served with no secret in an environment where `CRON_SECRET` was never set | `app/api/cron/backup/route.ts` (secret check near top of file) | `eefc498` | Confirm the check is `if (secret !== process.env.CRON_SECRET)` (fail-closed) and NOT `if (secret)` (fail-open — the original bug, which served the route to anyone when the env var was simply unset in a preview/deploy environment). |
| 8 | **Data exposure via cron response body** — backup endpoint echoing a direct link to a full database dump | `app/api/cron/backup/route.ts` | `e973bb8` | Confirm the JSON response never includes the uploaded backup's URL, that the `put()` call explicitly sets `addRandomSuffix: true`, and that backups older than 30 days get deleted (`RETENTION_DAYS` near top of file). |
| 9 | **File-upload content-type spoofing** — uploading an executable/script with a renamed `.pdf` extension | Upload entry points behind `EvidenceCell` / document upload | `98df264` | Confirm validation sniffs real file content (magic bytes), not just the filename extension or client-supplied `Content-Type` header, and that this check is wired into every upload path, not just the one it was originally caught on. |
| 10 | **Session not revoked on deactivation** — a deactivated user's existing JWT keeps working until it naturally expires | Auth.js session callback / `toggleUserActiveAction` (`app/app/admin/actions.ts`) | `02bbc33` | Deactivate a test `PARTNER_ORG` account while logged in as that account in a second browser session; confirm the next request gets bounced to login, not a working dashboard. |
| 11 | **Self-registration trust model** — anyone can create a `PARTNER_ORG` account against any verified org using any email address, no ownership proof | `app/signup/user/actions.ts` (full file, 71 lines) | `04f0334`, `9052ed2` | This is a documented, accepted tradeoff (see `CLAUDE.md`'s sign-up section), not a bug — confirm you agree with the risk acceptance rather than treating it as a finding to "fix." |
| 12 | **Password-reset enumeration** — response timing or content revealing whether an email is a real registered account | `app/forgot-password/actions.ts` (`requestPasswordResetAction`) + `lib/password-reset.ts` | self-reg round fix | Confirm the response is identical (same message, near-identical timing) for a real vs. fake email, and that the actual lookup/token/email work happens inside `after()`, off the response path. |
| 13 | **Signup/login race condition** — two concurrent signups with the same email both passing the uniqueness check | `app/signup/user/actions.ts:49-63` | self-reg round fix | Confirm the real guard is the caught Prisma unique-constraint violation in the `try/catch` (lines 54-63), not just the earlier `findUnique` at line 49 (which alone is race-prone). |
| 14 | **Server Action error redaction masking real failures** — a thrown error's real message never reaching the browser in production (this is also a UX bug, but check it doesn't mask a security-relevant denial) | Every action in `app/app/admin/actions.ts` | `02bbc33`, `9052ed2` | Spot-check 2-3 actions return `{error: "..."}` instead of `throw`, and that the internal `requireUserManager()`/`requireSuperAdmin()` throws are always caught by the calling action's own `try/catch`, never left to propagate to `error.tsx`. |

## Known, deliberate risk acceptances (flag disagreement, don't re-report as new findings)

- Vercel Blob store is public-access (see above) — mitigated by the attachments route's RBAC gate (#2), not eliminated.
- No CSP header, no migrations folder, no CI — solo-dev project, verification has been live/manual each round.
- Self-registration's no-email-verification model (#11).
- Rate limiting's fail-open behavior (#6).

## Commit history

59 commits total, all directly on `main` (no PR branches — this repo had no hosted
remote until this handoff, so there's no separate PR diff history to review beyond the
commits themselves). `git log --oneline` gives the full list; commit messages are
written to be self-explanatory about what changed and why. The hashes in the table
above are the only ones that matter for this review — everything else is feature work
unrelated to security.
