# CLAUDE.md — MRS Reporting Platform

Guidance for Claude Code (or any dev) picking up this project. Project root: `~/mrs-reporting-platform`. Production: https://mrs-reporting-platform.vercel.app

## What this is

A grant-reporting platform for Rainmatter Foundation/VIC and their CSR grantee organisations: a 17-section Annual Report form, RBAC'd dashboards, document storage, and a Super Admin panel — built against a real Postgres/Blob backend, not mock data.

## Stack

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind v4 · shadcn/ui · Recharts · Neon Postgres + Prisma 7 (`@prisma/adapter-neon`) · Vercel Blob (stands in for Oracle Cloud DMS, explicitly out of scope) · Auth.js v5 (Credentials, JWT sessions) · deployed on Vercel.

No migrations folder — schema changes via `npx prisma db push`, not `prisma migrate`. Coordinate before a second developer runs `db push` against production.

## Two parallel form systems — do not confuse them

1. **Public demo / mock form** — `/portfolio`, `/annual-report/[orgSlug]`, `/organisations/[orgSlug]` (no `/app` prefix, no login required). Reads from `data/form-sections.ts` and static fixtures in `data/`. This is the client's original pre-existing demo link — **never break it**, even when it looks redundant with the real app.
2. **Real, DB-backed app** — everything under `/app/*`, requires login. Form schema lives in Postgres (`FormSchemaVersion` → `FormSectionDef` → `FormQuestionDef`), editable via the Form Builder at `/app/admin/forms`. Version number keeps climbing with every edit (check `getActiveSchemaVersion()` for the current one rather than trusting a hardcoded number here) — archived history back to v1.0, never mutated in place, every edit clones + archives + publishes a new version.

Changing one does not change the other. A field added to `data/form-sections.ts` only shows up in the mock form; a field added via the Form Builder only shows up in the real app.

## Impact Dashboard — the 14-section analytical dashboard

`/app/dashboard` (portfolio-wide) and `/app/organisations/[orgSlug]/dashboard` (single-org) — distinct from `/app/portfolio`'s operational "who's submitted" view. Both pages render the exact same `<ImpactDashboardSections>` component, just with pre-filtered data, so there is only one place the 14 sections' logic lives.

- **Data**: `lib/data/impact-dashboard.ts`'s `getImpactDashboardData(user)` extracts real, structured rows for every section directly from `Submission.answers` (RBAC-scoped). A section the grantee never filled in contributes zero rows — `DashboardSection` then renders an honest "no data yet" empty state, never a fabricated number. **`OrgRef.cumulativeGrantReceived`/`cumulativeExpenditure` are Section 1's own authoritative figures — do NOT re-derive "grant received" by summing Section 2's receipts/expenditure repeatable tables**, which a grantee may leave partially filled or empty even when Section 1's totals are populated (caught and fixed live against Wildlife Conservation Trust's real data, which had exactly this gap).
- **Filtering**: `filterImpactDashboardData(data, filters)` is the one function both pages call — narrows by org/state/programme/grantType/projectStatus consistently, so the same filter semantics apply everywhere.
- **Shared UI**: `components/dashboard/dashboard-section.tsx` is the shell every section renders through — it alone implements "drill-down" (a dialog listing the real underlying rows) and "export" (client-side CSV via `lib/client-csv.ts`), so neither was rebuilt per section. `impact-filter-bar.tsx` is the global filter bar (URL search params); `comparison-panel.tsx` is 2+-org side-by-side mode; `bento-stat.tsx`/`target-progress-list.tsx`/`matrix-grid.tsx`/`narrative-card.tsx` are the non-generic visual primitives (bento stat tiles, target-vs-actual bars, a row×column heat matrix, qualitative insight cards) built to avoid the "generic admin-panel" look, loosely inspired by 21st.dev's dashboard component patterns (bento grids, stat cards with embedded context, contextual empty states).
- **Section 15 · Documents, Links & Full Report** — client follow-up items 5/6/7/8/9. Every real `Attachment` (Appendix included — `sectionId` isn't special-cased, so any section's upload shows up here), every grantee-pasted hyperlink found anywhere in a submission's answers (`lib/data/impact-dashboard.ts`'s `collectLinks` — scans recursively for `https?://` values that aren't `/api/attachments/...` uploads), and the same PDF/XLSX/CSV "download the whole report" links the Overview page already had. Documents reuse `AttachmentActions` (Preview/Download) — not reinvented.
- **The map is real** — `components/dashboard/india-map.tsx` is now a thin `next/dynamic(ssr:false)` wrapper around `leaflet-india-map.tsx` (Leaflet + `react-leaflet` + a real OpenStreetMap tile basemap), not the old stylized SVG silhouette. Real state (and, in org-spread/`mode="state"` callout view, district) boundaries live at `public/maps/india-states.geojson` / `india-districts.geojson`, sourced from DataMeet India's community-maintained shapefiles (**CC BY 4.0 — attribution is shown live in the map's own legend**, don't strip it), simplified via `mapshaper` for the web. Clicking a state in `mode="national"` sets the dashboard's existing `?state=` filter param (`ImpactDashboardSections`'s `handleStateClick`) — it reuses the filter bar's own mechanism rather than a separate interaction system. **If the map ever looks like tiles only fill half the container or an overlay looks misaligned during local dev, hard-restart the dev server before assuming it's a real bug** — Leaflet's imperative DOM lifecycle doesn't survive React Fast Refresh cleanly and leaves orphaned tile/pane elements across hot-reloads; this cost real debugging time once already and was a dev-only artifact, not a shipped bug (confirmed clean on a fresh server start). `components/dashboard/leaflet-india-map.tsx`'s `InvalidateSizeOnMount` (a `ResizeObserver` calling `map.invalidateSize()`) is a genuine, keep-it fix for the map's container not having its final layout size at Leaflet's first measurement.
- **Known, deliberate substitutions** (don't silently "fix" these into something fabricated):
  - **Collaboration (Section 13)** has no real inter-grantee network graph, because the form only captures Yes/No awareness + free-text notes, never which specific other grantee. Rendered as aggregate stats + narrative cards instead of a fake graph with invented edges.
  - **District boundaries are Census 2011 data** (`public/maps/india-districts.geojson`) — district-to-state attribution predates Telangana's 2014 split from Andhra Pradesh, so a few districts show under their pre-split state in that one file. The **state** boundaries (`india-states.geojson`, a separate, current dataset) correctly include Telangana as its own state — only the district layer has this one known gap.
  - **Time-series / cross-year comparison** isn't meaningfully buildable yet — only one real reporting year (`FY 2025–26`) exists. The Financial Year filter is real infrastructure, just with one option today.
  - **A true ad-hoc pivot/PowerBI-style analysis builder (any metric × any dimension) was not built.** The filter bar + comparison panel + `MatrixGrid` cover a meaningful chunk of "fluid, customisable" analysis, but not arbitrary cross-tabulation. The client offered a call to clarify the exact shape wanted — worth taking them up on it before building further here.

## RBAC model

5 roles, enforced server-side in `lib/authz/scope.ts` (not just hidden UI — direct URL access to an out-of-scope org 404s):
- `SUPER_ADMIN` — sees/edits everything, including `/app/admin/forms` (Form Builder) and `/app/admin/audit` (Audit Log)
- `VIC_ADMIN` ("Admin") — view-all (no thematic scoping — removed per review #2, "all VIC staff should have access to all organisations"). Also manages user accounts at `/app/admin/users`, but restricted to creating/activating/deactivating `PARTNER_ORG` accounts only (review #7) — cannot touch other `VIC_ADMIN`/`SUPER_ADMIN`/`ZBL`/`RMF` rows, and that page's user list/table is pre-filtered server-side to `PARTNER_ORG` only when the viewer is `VIC_ADMIN`.
- `ZBL`, `RMF` — view-all, edit nothing
- `PARTNER_ORG` — scoped to their own organisation only, can edit their own report. **No user-management access of any kind** (the earlier org-self-service "Team" feature at `/app/team` was built, then explicitly reversed per review #7 — don't rebuild it without being asked again).

`User.thematicAreas` still exists in the schema (harmless, unread) — don't resurrect it for access control without an explicit instruction, that's the opposite of what review #2 asked for.

## Sign-up: registering an org vs. creating a user profile (`app/register/`, `app/signup/`)

Client follow-up round 2 — the original design welded "register an org" and "create a user
account" together through one bookmarkable token link, so only whoever held that one link
could ever create an account for the org. The client flagged this as impractical the moment a
second representative needed to join, or the first person closed the tab. Now these are two
fully independent processes, reachable from `/signup` (a plain chooser page) at any time, by
any number of people, with no shared state between visits.

- **Lifecycle unchanged**: `Organisation.verificationStatus` (`PENDING` → `VERIFIED` | `REJECTED`). Every org, admin-created or self-registered, starts `PENDING` and needs an explicit Verify.
- **`/register`** — org sign-up only, unchanged in substance from round 1 (`registerOrganisationAction`, same fields/slug logic via `lib/org-slug.ts`). The only change: it no longer generates a token or redirects anywhere — it returns `{success: true}` and the page shows an inline confirmation telling the submitter to contact their VIC POC, and that once verified, **anyone** from the org can create a login at `/signup/user`. No token exists anywhere in this flow anymore — `Organisation.registrationToken` and its index were dropped from the schema.
- **`/signup/user`** — the independent "Create a User Profile" page, the actual replacement for the old token/status-page flow. A Server Component lists every live `Organisation` (id, name, verificationStatus, rejectionReason); the client component renders a `Select` dropdown with a ✓ next to verified orgs (the literal tick-mark the client asked for) and "(not yet verified)" on the rest. `lib/org-lookup.ts`'s pure `deriveOrgLookupStatus(org)` maps the selected org to one of `verified` / `pending` / `rejected` — tested in `tests/org-lookup.test.ts` (replaces the removed `lib/org-registration-status.ts` / `tests/org-registration-status.test.ts`, which assumed the token model). Selecting a `VERIFIED` org reveals the create-account form (`createUserProfileAction`, `app/signup/user/actions.ts`) inline; selecting pending/rejected shows the same "contact your VIC POC" messaging the old status page used, including the rejection reason when there is one. **Deleted orgs disappear from this dropdown automatically** (it's a live query, not a cached list) — this was explicitly part of the client's ask in complaint #3. Rejected orgs still show (with their reason) rather than being hidden, matching the client's own spec that the lookup should surface verification state, not filter it away.
- **Trust boundary, stated plainly**: anyone can attempt to create a `PARTNER_ORG` account against any `VERIFIED` org from this dropdown, with no email-ownership verification of the address they type in — no stronger a check than an admin creating a user today, just self-service, same tradeoff as round 1's token link had, just without the token's false sense of exclusivity (a token link never actually verified an address either). `createUserProfileAction` re-validates the org's `verificationStatus` server-side — it never trusts whatever the client-rendered dropdown claims.
- **Rate-limited** (`lib/rate-limit.ts`, DB-backed, 5 submissions per IP per hour) — same as `/register`. Fails open on its own DB error.
- **Removed this round**: `app/register/status/[token]/*` (page, actions, form component) — fully superseded by `/signup/user`. `/login`'s "New organisation? Register here" link now points to `/signup` (the chooser), not straight to `/register`.
- **Not built**: resubmitting/editing a rejected org profile — rejected orgs are told to contact their VIC POC, same as pending ones. Reopening a reviewed profile for edits is its own scope (versioning, re-triggering review) — flag it if actually needed later, don't guess at it.

## Server Action errors: never `throw` a user-facing message

**Root cause of the "Minified React error #441" the client reported twice.** Next.js
redacts the real `.message` of any error a Server Action throws, in *production builds only*
— replaced with a generic message + a `digest`. This is invisible in local dev (messages
aren't redacted there), which is exactly why a fix that looked fine locally still showed the
cryptic error in production. It wasn't a bug in delete's logic — `deleteOrganisationAction`
worked correctly; its real error message just never reached the browser.

The fix, applied to every action in `app/app/admin/actions.ts` (11 functions): **never throw
for anything the user is meant to read — always `return {error: "..."}`**, same pattern this
app already used correctly in `registerOrganisationAction` and `changePasswordAction`. Every
call site reads that returned value directly (`useTransition` + `result.error`, or
`useActionState` for forms) instead of relying on a caught exception or `error.tsx`. The
internal `requireUserManager()`/`requireSuperAdmin()` auth guards still throw — each calling
action wraps its own body in try/catch, so any throw (including an auth-guard's) becomes
`{error: e.message}` before it can reach the framework's redaction. If a future action throws
instead of returning `{error}`, assume its real message will never be visible in production —
test error paths in prod, not just dev, going forward.

## Organisation Edit / Delete (`/app/admin/users`)

- **Edit** (`editOrganisationAction`, new this round) — same fields as `createOrganisationAction` (name, orgType, contactEmail, contactPhone, states), toggle-to-inline-form UI (`edit-org-cell.tsx`, same pattern as `EditableEmailCell`). Does **not** touch `verificationStatus` — editing profile details is a separate concern from re-verifying, so it doesn't silently re-pend an already-verified org.
- **Delete** (`deleteOrganisationAction`) — gate changed from Super-Admin-only to `requireUserManager()` (same as create/verify/reject). Super-Admin-only was the actual reason the client's day-to-day `VIC_ADMIN` accounts perceived delete as broken — the button simply didn't render for their role. Confirmation upgraded from a single click to typing the exact org name into an `AlertDialog` (`delete-org-button.tsx`), proportionate to now being reachable by more accounts. Real FK behavior (confirmed directly against `pg_constraint`, not just Prisma's documented defaults): `AuditLog`/`User` → `SET NULL` on org delete, `Attachment`/`Programme`/`Submission` → `CASCADE`.

## Forgot password (`app/forgot-password/`)

Self-service password reset from the login page, built on `lib/password-reset.ts`'s `issuePasswordResetToken` — the one function both this and the admin-triggered `sendPasswordResetLinkAction` (`/app/admin/users`) call, after a `/review` pass caught them as independently-duplicated token generation/TTL/email-copy logic that could drift out of sync. The one real behavioral difference: `requestPasswordResetAction` **always** returns the same generic "if that email is registered..." message regardless of whether a match was found — standard anti-enumeration practice, and unlike the admin-triggered version, there's no trusted admin in the loop to safely show the real link on screen (that would hand an attacker a working account-takeover link for whatever email they typed in). The lookup/token/email work itself runs inside Next's `after()`, off the response path entirely — a `/review` finding caught the original inline version as a timing oracle (a real match took measurably longer than a non-match, even with an identical response), latent today only because Resend isn't configured yet. Rate-limited the same way as `/register` (`lib/rate-limit.ts`, 5/IP/hour) — both are fully public, unauthenticated endpoints. **Hard dependency**: only actually delivers once `RESEND_API_KEY` + a verified sending domain are set in Vercel (still not configured as of this round) — until then this generates a token nobody receives. The admin-triggered flow stays as the working fallback in the meantime.

## Grantee tiers

Computed, not stored — `lib/data/tier.ts`'s `tierForGrant()` derives A (≤₹1cr) / B (≤₹5cr) / C (>₹5cr) from `a1.cumulativeGrantReceived`, falling back to the org's last submission's figure before that field is filled. Two Section 1 questions (`iaByExternalAgency`, `impactAssessmentReport`) are gated to B/C via `FormQuestionDef.tierGate` (a `Json` column, `["B","C"]`).

## Question numbering (`lib/form-numbering.ts`)

The "1a.", "2d." prefixes shown on the form, in the wide-format CSV, and in the PDF export are all computed from the SAME shared `letterFor()`/section-order logic — never hardcoded. A field can carry `numberOverride` (e.g. `"1l.1"`) to show a custom sub-number instead of the computed letter; by default an overridden field still consumes a letter slot (it's just a custom label for "the next field in sequence"). Set `consumesLetterSlot: false` only on a field that's a genuinely NEW addition inserted alongside another override without disturbing the surrounding lettering (e.g. Section 1's `grantAgreementYear`, added right after `grantYear`'s `"1l.1"` override as `"1l.2"` — only the first of the pair advances the counter). Get this wrong and either two fields collide on the same letter, or everything after silently shifts by one — verify any new override live, not just by reading the code.

**Fixed, deep-dive audit round**: the claim above wasn't actually true before this round — the live form (`form-question-panel.tsx`) numbered only fields VISIBLE to the current grantee (so a hidden conditional/tier-gated field never left a gap), while the CSV/PDF export numbers every field by its STATIC schema position (so columns stay stable across submissions). For any org missing a conditional/tier-gated field, the same question got a different letter on the form than in that org's own exported report. Client-confirmed decision: the export's numbering wins — the form now also numbers by static position, so a hidden field leaves a visible gap (e.g. "1a", "1c" with "1b" hidden) rather than silently relettering. Both now genuinely share the same scheme, as this section always claimed.

## Known limitations (don't re-discover these, they're intentional/flagged)

- **Vercel Blob store is public-access**, not private — it was provisioned public and `put(..., { access: "private" })` against it throws `Cannot use private access on a public store` (confirmed live, twice now — see `lib/blob.ts`). The app never links to a raw blob URL (everything goes through `/api/attachments/[id]`, which re-checks org RBAC first), but a leaked raw URL would still work. Fixing this needs a new private-access store provisioned from scratch and a migration of every stored `blobUrl`, not a config flip — hasn't been done.
- **Backups are a JSON snapshot** (`/api/cron/backup`, daily via `vercel.json`'s cron), not a binary Postgres dump — no `pg_dump` binary in a Vercel function. Password hashes AND password-reset tokens excluded (both are bearer credentials, same reasoning). Security pass this round: the route used to return its own backup file's URL in the JSON response — since the Blob store can't be private (above), that meant anyone who ever saw this endpoint's response got a direct link to a full dump of every organisation's data, including every attachment's raw `blobUrl` (bypassing the RBAC-checked `/api/attachments/[id]` proxy entirely). Fixed: the URL is no longer returned, the upload now explicitly sets `addRandomSuffix: true` (wasn't set before — the SDK's own docs give inconsistent defaults across its functions, so this is no longer left to chance), and backups older than 30 days are deleted automatically so the number of live dump URLs doesn't grow forever. The store itself is still public — this closes the actual leak vector, not the underlying constraint.
- **No migrations, no CSP header, no automated test suite.** All verification this round was live (browser automation + direct DB checks).
- **Form Builder** can edit question label/help text/required/MCA-mandatory/options and section guidance text, and add/remove/reorder whole sections or questions — but **not** columns inside an existing repeatable table (e.g. adding a column to the SDG rows still needs a code change).
- **Reporting year filter on the dashboard** only has one real year of data (`FY 2025–26`) — the filter UI is wired correctly but there's nothing to switch to yet.
- **`Programme` table still has no real write path, and nothing reads it anymore.** Resolved (client-confirmed, not guessed): the org Overview page's and Portfolio page's "Programmes/Projects" KPI used to come from `prisma.programme.count(...)` — now both read from `Submission.answers.a3.projects` via `lib/data/project-counts.ts`, the same source and Ongoing/Completed/Extended bucketing the Impact Dashboard already used. This was a known, accepted tradeoff going in: the existing seeded demo orgs' previously-populated counts on these two pages now show real (often 0, since most seed orgs have no actual Section 3 submission data) numbers instead of the old fixture-backed ones — a visible change, not a silent side-effect, confirmed with the client before making it. The `Programme` table and its `prisma.programme.*` calls in the backup cron and seed script are otherwise untouched (harmless, just unused by any UI now).

## Daily report email (`lib/email.ts`, `lib/report-email.ts`)

Infra is fully built and wired into a daily cron (`/api/cron/email-report`, 05:00 UTC, see `vercel.json`) plus a manual "Send Now" button on `/app/admin/users` — but it's **inactive** until these env vars are set in Vercel:
- `RESEND_API_KEY` — from resend.com. Needs a **verified sending domain** in the Resend dashboard for real delivery (the sandbox `onboarding@resend.dev` sender only delivers to the account owner's own email).
- `REPORT_EMAIL_RECIPIENTS` — comma-separated list of who should receive it.
- `REPORT_EMAIL_FROM` (optional) — defaults to the Resend sandbox address; set to an address on your verified domain once one exists.

Every call path checks for these first and returns a clear "not configured" result instead of throwing — confirmed live (`curl /api/cron/email-report` returns `{"sent":false,"reason":"..."}", 202`) — so this is safe to leave as-is until credentials are provided; nothing else in the app depends on it.

## Credentials (seed data — see `prisma/seed.ts`)

All demo accounts share the password `ChangeMe!2026`. **Rotate these before any real external exposure** — they're seed defaults, not meant to survive into a real launch.

| Role | Email |
|---|---|
| Super Admin | `vyshak@rainmatter.com` |
| VIC Admin (Livelihoods) | `nasrulla@vic.org.in` |
| VIC Admin (Education) | `chaitra.rao@vic.org.in` |
| VIC Admin (Conservation & Restoration) | `aravind@vic.org.in` |
| ZBL Reviewer (view-all) | `viewer@zbl.org` |
| RMF Reviewer (view-all) | `viewer@rmf.org` |
| Partner Org admin (any of 8 orgs) | `admin@<orgslugwithoutdashes>.org` — e.g. `admin@wildlifeconservationtrust.org` |

## Local dev

```bash
npm install          # postinstall runs `prisma generate`
npm run dev           # Turbopack dev server, port 3000
npx prisma db push    # after any schema.prisma change
```

`.env.local` / `.env` hold `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BLOB_READ_WRITE_TOKEN`, etc. — pull fresh with `vercel env pull` if missing.

`npm test` uses `node --env-file-if-exists=.env.local` — found the hard way: plain `node --test` doesn't auto-load `.env.local` the way `next dev`/`prisma` CLI commands do, so any test file that imports something which transitively touches `lib/db/client.ts` (which throws immediately if `DATABASE_URL` is unset) used to fail outside of those tools' own env loading. Keep this flag if the test script is ever touched again.

## Deploying

`vercel --prod --yes` from the project root. `CRON_SECRET` is set (production + preview) so `/api/cron/backup` is authenticated — Vercel's own Cron trigger sends it automatically.

## Per-section submission locking (review #4/#5)

A SUBMITTED report is **not** locked all-or-nothing. Only a section that was already "Completed" (per the stored `Submission.sectionCompletion` snapshot) at submission time is locked; any section that was Pending/Partial stays open for the organisation to keep filling in and saving — no Super Admin needed just to finish what was never done. Enforced in BOTH places, not just the UI:
- Client (`components/form/real-annual-report-form.tsx`): `lockedSectionIds` is frozen once at page load from `initialAnswers`/`initialStatus` (not reactive to further edits in the same sitting, so a field doesn't go non-interactive mid-typing).
- Server (`app/app/report/[orgSlug]/actions.ts`'s `protectCompletedSections()`): on every save, any section already "Completed" in the EXISTING DB row has its answers forcibly restored to the stored original, regardless of what the client sent — so a stale or tampered client can never actually change a locked section. Verified live against Wildlife Conservation Trust's real submission: edited an open section, saved, confirmed the completed sections' data and the original `submittedAt` were untouched.

A Super Admin's `returnSubmissionAction` (status → RETURNED) is still the only way to reopen a section that WAS already complete and needs a genuine correction — that escape valve is unchanged.

## Session log (most recent work, reverse chronological)

- **Latest round, full-codebase deep-dive audit**: parallel correctness audit across the data/computation layer, dashboard components, form field components, real app pages, and the separate mock/demo form system — found and fixed 19 real bugs (wrong submission-status labels feeding multiple KPIs/exports, MCA completion measured against the wrong schema version, two Portfolio charts silently reading the orphaned `Programme` table and rendering empty for any post-seed org, every sustainability mechanism mislabeled "Mechanism" instead of its real name, achievement % computed with inconsistent semantics between the Comparison panel and everywhere else, a stale-closure bug in repeatable-table evidence uploads that could corrupt/resurrect row data on normal usage, an RBAC-bypass edge case for an orphaned Partner Org account, a dashboard comparison-mode year-filter bypass, plus 7 bugs in the mock/demo system including 4 of 12 org-detail tabs 404ing for any custom-registered org). Also live-verified H1 (session revocation — found and fixed a real redirect-loop bug: a deactivated user's still-valid JWT bounced `/login`↔`/app` forever instead of landing on a clean sign-in screen) and H3 (the redacted-error fix) directly in production. Separately: migrated the 3 live VIC Admin accounts' login emails from `@vic.org` to the client-confirmed `@vic.org.in` addresses (via `updateUserEmailAction`, properly audit-logged) — the seed script had already been updated to this domain in a prior round with the comment "Client-confirmed real addresses," but the actual production rows were apparently never migrated; see the Credentials table below for the corrected addresses.
- **Earlier round, `/review` pass**: dispatched independent security + testing/maintainability reviews against the self-registration/forgot-password diff before shipping. Fixed: zero rate limiting on the two new public endpoints (`lib/rate-limit.ts`, DB-backed, fails open); a timing oracle in forgot-password (moved the lookup/token/email work into Next's `after()`, off the response path — latent today since Resend isn't configured, would've activated the moment it was); real duplication between the admin-triggered and self-service password-reset paths (extracted `lib/password-reset.ts`'s `issuePasswordResetToken`, which also closed a missing-audit-log gap on the self-service path); a hand-rolled enum type instead of importing the real Prisma one; a misleading error message for a rejected org; zero test coverage on `slugify`. Also fixed, independently of the review: a race condition in `registerUserForOrgAction` where two concurrent same-email submissions could both pass the existence check (now caught via try/catch on the unique-constraint violation), and a previously-latent `npm test` bug (plain `node --test` never loaded `.env.local`, unlike every other tool in this stack — fixed with `--env-file-if-exists`). Deliberately **not** fixed: the registration token's indefinite, unverified-email trust model (MEDIUM severity, confidence 6/10) — flagged in the dedicated section above as an accepted tradeoff, not a silent gap, since a real fix needs either a token-reissue admin flow or the same Resend dependency already blocking forgot-password.
- **Latest round**: organisation self-registration + VIC approval workflow and self-service
  forgot-password (see dedicated sections above) — client-requested, replacing the
  VIC-creates-everything flow for new orgs. Immediately before this: a `/plan-ceo-review` +
  `/investigate` pass that closed a real data-exposure hole (the daily backup route was
  echoing its own full-database-dump URL in its response — fixed, plus 30-day retention),
  fixed a non-atomic form-schema-publish bug that could have silently broken the live form
  platform-wide on a dropped connection, fixed `logAudit`/`notify*` throwing past a caller
  and making a genuinely successful submission look like a failure to the end user, fixed a
  login-lockout race condition (concurrent wrong-password attempts under-counting), and
  added real test coverage for RBAC scoping and per-section submission locking — the two
  places a bug would have the highest blast radius, previously verified only by hand each
  round.
- **This round**: closed the gap the client reported between the new Impact Dashboard and the older Overview page — added Section 15 (Documents, Links & Full Report; see above), fixed the Section 3 project-count stat to show Total/Ongoing/Completed/Extended (was a single "Ongoing" tile), and in doing so found and documented (not fixed — see "Known limitations") that the Overview/Portfolio pages' own project counts read from an orphaned `Programme` table with no real write path. Replaced the stylized SVG map with a real Leaflet + OpenStreetMap + DataMeet-India-shapefile map (see "The map is real" above) — click-to-filter wired into the dashboard's existing `?state=` param. Admin: "Add an organisation" inline form (`createOrganisationAction`), self-service password change (`/app/settings`, every role), a hard `deleteUserAction` (blocked — cleanly, via a new `app/app/error.tsx` boundary, not a crash — when the account has real audit/upload history, by design), and the user table on `/app/admin/users` now groups by organisation so "who has access from this org" is scannable at a glance. Live-tested throughout against the real dev server + real DB (created and deleted a zero-history test user end-to-end; confirmed a history-bearing account correctly refuses hard delete; verified the new Section 15 against a real temporarily-inserted test attachment + test link, then cleaned both up).
- **Earlier this round**: built the 14-section Impact Dashboard (see dedicated section above) — `/app/dashboard` + `/app/organisations/[orgSlug]/dashboard`, global filters, comparison mode, drill-down, CSV export, all from real extracted data. Caught and fixed a real bug during live testing: the dashboard's "grant received" figure was initially summing Section 2's receipts table (often empty) instead of Section 1's authoritative cumulative figure — verified against Wildlife Conservation Trust's actual ₹1.8cr before shipping.
- **Second client feedback batch**: per-section submission locking (see above — review #4/#5, replaces the old all-or-nothing lock); removed VIC_ADMIN thematic scoping entirely, all VIC staff see every org (review #2); reversed the org-self-service "Team" feature from last round — `/app/team` deleted, `User.isOrgAdmin` column dropped — user/account management is now `VIC_ADMIN` ("Admin") + `SUPER_ADMIN` only, with `VIC_ADMIN` restricted to `PARTNER_ORG` accounts only (review #7); added `User.tempPassword` (plaintext, auto-cleared on that user's first login) + a credentials table on `/app/admin/users` showing name/org/email/temp password/created/live access status (review #1); CSV **and XLSX** export everywhere the wide-format export already existed (`lib/xlsx-export.ts`, `exceljs` — review #9, explicitly called out as top priority); daily report-email infra (`lib/email.ts`, `lib/report-email.ts`, Resend — inactive until `RESEND_API_KEY`/`REPORT_EMAIL_RECIPIENTS` are set, see "Daily report email" below).
- **Earlier**: wide-format CSV export rewrite (`lib/submission-export.ts` — one row per submission, one column per question, same numbering as the live form; replaced the old one-row-per-answer-leaf export); Analytics Summary CSV redesign (`/app/export/organisations` now includes section-wise/MCA completion %, no longer duplicates the Submissions tab); "Download Full Report" PDF export (`lib/submission-pdf.tsx`, `@react-pdf/renderer` — watch for the ₹-glyph issue noted in that file, Helvetica can't render it, hence the `pdfSafeText` → "Rs." substitution); Documents section readability fixes (no more truncated filenames, a real Preview dialog + explicit Download button, `/api/attachments/[id]?download=1`); fixed a fake/non-functional file-upload button on repeatable-table Evidence cells (`EvidenceCell` — the paperclip previously never actually uploaded anything); Section 1 "1l.1"/"1l.2" question split + new `numberOverride`/`consumesLetterSlot` mechanism (see above — this went through two iterations, the first one had a lettering-collision bug caught by live-testing, not just reading the diff); "Other"-option explain textboxes on Section 2 and Section 7 repeatable tables (`FormFieldColumn.otherTrigger`); fixed a locked-submission scroll bug (`pointer-events-none` was on the scroll container itself, not just its content); chart tooltip overlap fixes (donut tooltip repositioned off-center, RankedBarChart's redundant hover tooltip removed since it duplicated the bar's own direct label); added a Programmes/Projects KPI to the org detail page (was only on the Portfolio page).
- **Even earlier**: Grantee tiering (end-to-end, DB-migrated), dashboard filters (year/tier/theme) + tier breakdown + geographic map, form autosave + review screen + appendix section, Form Builder options/guidance editing, a security pass (file upload validation, RBAC'd document downloads, login brute-force lockout, baseline security headers), `/api/health`, automated backup cron, storage usage stats, `docs/SUPER_USER_GUIDE.md` + `docs/HANDOVER.md`.
- **Oldest**: full backend build (Neon/Prisma/Auth.js/RBAC/versioned form schema), chart-rich dashboards (Portfolio + org detail, reusing existing Recharts components), locked-submission UX fix, auto-calculated financial totals, Form Builder section/question add-remove-reorder.

## Not yet done

- **A true ad-hoc pivot/PowerBI-style analysis builder** — see the Impact Dashboard section above. The client offered a call to clarify scope; worth taking before building further here.
- **#3 VIC logo placement** — explicitly delegated to a human (Vyshakh), not a coding task.
- **#6 multi-user concurrent editing / chronological attribution** — answered in prose, not built: today, multiple accounts CAN edit simultaneously, but autosave sends the whole `answers` blob per save, so concurrent edits from two different sessions risk last-write-wins with no per-field attribution. Needs a real design decision (field-level locking? operational-transform merge? just better conflict detection?) before building — flagged, not guessed at.
- **#8 shared "Impact ID" login for all VIC staff** — answered in prose: technically trivial (use one shared `VIC_ADMIN` account), but trades away per-person audit-trail attribution. Policy call for the client, not something to build without their decision.
