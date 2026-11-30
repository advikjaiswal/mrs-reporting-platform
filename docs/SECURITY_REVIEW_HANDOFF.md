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

## Where I'd focus a fresh pair of eyes

1. **`lib/authz/scope.ts`** — the one place RBAC scoping is enforced server-side. If
   there's a bypass anywhere, it's either here or in a page/action that forgot to call it.
2. **Every Server Action under `app/app/admin/actions.ts`** — these are the
   highest-privilege mutations in the app (user/org create/delete, password reset,
   email trigger). Confirm each one's auth guard actually matches what the UI implies.
3. **`/api/attachments/[id]`** — the one checkpoint between the public Blob store and
   actual access control. If this route's RBAC check has a gap, the "store is public but
   gated" model (above) falls apart entirely.
4. **Rate limiting** (`lib/rate-limit.ts`) — DB-backed, fails open on its own DB error.
   Confirm that fail-open behavior is acceptable to you; it was a deliberate tradeoff
   (availability over strictness) but worth an independent opinion.
5. **File upload handling** — `EvidenceCell`/attachment upload paths. Content-sniffing
   was added 2026-11-15; confirm it's actually wired into every upload entry point, not
   just the one it was caught on.
6. **Self-registration + password reset flows** (`app/signup/`, `app/forgot-password/`,
   `lib/password-reset.ts`) — newest code, most exposed to the public internet,
   unauthenticated by definition.

## Commit history

58 commits total, all directly on `main` (no PR branches — this repo had no hosted
remote until this handoff, so there's no separate PR diff history to review beyond the
commits themselves). `git log --oneline` gives the full list; commit messages are
written to be self-explanatory about what changed and why.
