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
- **Known, deliberate substitutions** (don't silently "fix" these into something fabricated):
  - **Collaboration (Section 13)** has no real inter-grantee network graph, because the form only captures Yes/No awareness + free-text notes, never which specific other grantee. Rendered as aggregate stats + narrative cards instead of a fake graph with invented edges.
  - **Geographic maps** use the existing stylized state-level `IndiaMap` (not real lat/lng projection — the outline SVG isn't geographically accurate, so plotting real GPS coordinates on it would look wrong). Section 3's real per-project GPS coordinates (when a grantee provides them) are parsed (`parseGps`) but surfaced in the drill-down table, not plotted precisely.
  - **Time-series / cross-year comparison** isn't meaningfully buildable yet — only one real reporting year (`FY 2025–26`) exists. The Financial Year filter is real infrastructure, just with one option today.

## RBAC model

5 roles, enforced server-side in `lib/authz/scope.ts` (not just hidden UI — direct URL access to an out-of-scope org 404s):
- `SUPER_ADMIN` — sees/edits everything, including `/app/admin/forms` (Form Builder) and `/app/admin/audit` (Audit Log)
- `VIC_ADMIN` ("Admin") — view-all (no thematic scoping — removed per review #2, "all VIC staff should have access to all organisations"). Also manages user accounts at `/app/admin/users`, but restricted to creating/activating/deactivating `PARTNER_ORG` accounts only (review #7) — cannot touch other `VIC_ADMIN`/`SUPER_ADMIN`/`ZBL`/`RMF` rows, and that page's user list/table is pre-filtered server-side to `PARTNER_ORG` only when the viewer is `VIC_ADMIN`.
- `ZBL`, `RMF` — view-all, edit nothing
- `PARTNER_ORG` — scoped to their own organisation only, can edit their own report. **No user-management access of any kind** (the earlier org-self-service "Team" feature at `/app/team` was built, then explicitly reversed per review #7 — don't rebuild it without being asked again).

`User.thematicAreas` still exists in the schema (harmless, unread) — don't resurrect it for access control without an explicit instruction, that's the opposite of what review #2 asked for.

## Grantee tiers

Computed, not stored — `lib/data/tier.ts`'s `tierForGrant()` derives A (≤₹1cr) / B (≤₹5cr) / C (>₹5cr) from `a1.cumulativeGrantReceived`, falling back to the org's last submission's figure before that field is filled. Two Section 1 questions (`iaByExternalAgency`, `impactAssessmentReport`) are gated to B/C via `FormQuestionDef.tierGate` (a `Json` column, `["B","C"]`).

## Question numbering (`lib/form-numbering.ts`)

The "1a.", "2d." prefixes shown on the form, in the wide-format CSV, and in the PDF export are all computed from the SAME shared `letterFor()`/section-order logic — never hardcoded. A field can carry `numberOverride` (e.g. `"1l.1"`) to show a custom sub-number instead of the computed letter; by default an overridden field still consumes a letter slot (it's just a custom label for "the next field in sequence"). Set `consumesLetterSlot: false` only on a field that's a genuinely NEW addition inserted alongside another override without disturbing the surrounding lettering (e.g. Section 1's `grantAgreementYear`, added right after `grantYear`'s `"1l.1"` override as `"1l.2"` — only the first of the pair advances the counter). Get this wrong and either two fields collide on the same letter, or everything after silently shifts by one — verify any new override live, not just by reading the code.

## Known limitations (don't re-discover these, they're intentional/flagged)

- **Vercel Blob store is public-access**, not private — it was provisioned public and Vercel doesn't support flipping an existing store to private. The app never links to a raw blob URL (everything goes through `/api/attachments/[id]`, which re-checks org RBAC first), but a leaked raw URL would still work. Fixing this needs a new private-access store provisioned from scratch.
- **Backups are a JSON snapshot** (`/api/cron/backup`, daily via `vercel.json`'s cron), not a binary Postgres dump — no `pg_dump` binary in a Vercel function. Password hashes excluded.
- **No migrations, no CSP header, no automated test suite.** All verification this round was live (browser automation + direct DB checks).
- **Form Builder** can edit question label/help text/required/MCA-mandatory/options and section guidance text, and add/remove/reorder whole sections or questions — but **not** columns inside an existing repeatable table (e.g. adding a column to the SDG rows still needs a code change).
- **Reporting year filter on the dashboard** only has one real year of data (`FY 2025–26`) — the filter UI is wired correctly but there's nothing to switch to yet.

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
| VIC Admin (Livelihoods) | `nasrulla@vic.org` |
| VIC Admin (Education) | `chaitra@vic.org` |
| VIC Admin (Conservation & Restoration) | `aravind@vic.org` |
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

## Deploying

`vercel --prod --yes` from the project root. `CRON_SECRET` is set (production + preview) so `/api/cron/backup` is authenticated — Vercel's own Cron trigger sends it automatically.

## Per-section submission locking (review #4/#5)

A SUBMITTED report is **not** locked all-or-nothing. Only a section that was already "Completed" (per the stored `Submission.sectionCompletion` snapshot) at submission time is locked; any section that was Pending/Partial stays open for the organisation to keep filling in and saving — no Super Admin needed just to finish what was never done. Enforced in BOTH places, not just the UI:
- Client (`components/form/real-annual-report-form.tsx`): `lockedSectionIds` is frozen once at page load from `initialAnswers`/`initialStatus` (not reactive to further edits in the same sitting, so a field doesn't go non-interactive mid-typing).
- Server (`app/app/report/[orgSlug]/actions.ts`'s `protectCompletedSections()`): on every save, any section already "Completed" in the EXISTING DB row has its answers forcibly restored to the stored original, regardless of what the client sent — so a stale or tampered client can never actually change a locked section. Verified live against Wildlife Conservation Trust's real submission: edited an open section, saved, confirmed the completed sections' data and the original `submittedAt` were untouched.

A Super Admin's `returnSubmissionAction` (status → RETURNED) is still the only way to reopen a section that WAS already complete and needs a genuine correction — that escape valve is unchanged.

## Session log (most recent work, reverse chronological)

- **This round**: built the 14-section Impact Dashboard (see dedicated section above) — `/app/dashboard` + `/app/organisations/[orgSlug]/dashboard`, global filters, comparison mode, drill-down, CSV export, all from real extracted data. Caught and fixed a real bug during live testing: the dashboard's "grant received" figure was initially summing Section 2's receipts table (often empty) instead of Section 1's authoritative cumulative figure — verified against Wildlife Conservation Trust's actual ₹1.8cr before shipping.
- **Second client feedback batch**: per-section submission locking (see above — review #4/#5, replaces the old all-or-nothing lock); removed VIC_ADMIN thematic scoping entirely, all VIC staff see every org (review #2); reversed the org-self-service "Team" feature from last round — `/app/team` deleted, `User.isOrgAdmin` column dropped — user/account management is now `VIC_ADMIN` ("Admin") + `SUPER_ADMIN` only, with `VIC_ADMIN` restricted to `PARTNER_ORG` accounts only (review #7); added `User.tempPassword` (plaintext, auto-cleared on that user's first login) + a credentials table on `/app/admin/users` showing name/org/email/temp password/created/live access status (review #1); CSV **and XLSX** export everywhere the wide-format export already existed (`lib/xlsx-export.ts`, `exceljs` — review #9, explicitly called out as top priority); daily report-email infra (`lib/email.ts`, `lib/report-email.ts`, Resend — inactive until `RESEND_API_KEY`/`REPORT_EMAIL_RECIPIENTS` are set, see "Daily report email" below).
- **Earlier**: wide-format CSV export rewrite (`lib/submission-export.ts` — one row per submission, one column per question, same numbering as the live form; replaced the old one-row-per-answer-leaf export); Analytics Summary CSV redesign (`/app/export/organisations` now includes section-wise/MCA completion %, no longer duplicates the Submissions tab); "Download Full Report" PDF export (`lib/submission-pdf.tsx`, `@react-pdf/renderer` — watch for the ₹-glyph issue noted in that file, Helvetica can't render it, hence the `pdfSafeText` → "Rs." substitution); Documents section readability fixes (no more truncated filenames, a real Preview dialog + explicit Download button, `/api/attachments/[id]?download=1`); fixed a fake/non-functional file-upload button on repeatable-table Evidence cells (`EvidenceCell` — the paperclip previously never actually uploaded anything); Section 1 "1l.1"/"1l.2" question split + new `numberOverride`/`consumesLetterSlot` mechanism (see above — this went through two iterations, the first one had a lettering-collision bug caught by live-testing, not just reading the diff); "Other"-option explain textboxes on Section 2 and Section 7 repeatable tables (`FormFieldColumn.otherTrigger`); fixed a locked-submission scroll bug (`pointer-events-none` was on the scroll container itself, not just its content); chart tooltip overlap fixes (donut tooltip repositioned off-center, RankedBarChart's redundant hover tooltip removed since it duplicated the bar's own direct label); added a Programmes/Projects KPI to the org detail page (was only on the Portfolio page).
- **Even earlier**: Grantee tiering (end-to-end, DB-migrated), dashboard filters (year/tier/theme) + tier breakdown + geographic map, form autosave + review screen + appendix section, Form Builder options/guidance editing, a security pass (file upload validation, RBAC'd document downloads, login brute-force lockout, baseline security headers), `/api/health`, automated backup cron, storage usage stats, `docs/SUPER_USER_GUIDE.md` + `docs/HANDOVER.md`.
- **Oldest**: full backend build (Neon/Prisma/Auth.js/RBAC/versioned form schema), chart-rich dashboards (Portfolio + org detail, reusing existing Recharts components), locked-submission UX fix, auto-calculated financial totals, Form Builder section/question add-remove-reorder.

## Not yet done from the client's second batch

- **The 14-section custom dashboard redesign** (specific chart types per section, drill-down, comparison mode, time-series, map exploration, 21st.dev-style components) — explicitly deferred by the client's own framing ("before doing that, here are..."), not started.
- **#3 VIC logo placement** — explicitly delegated to a human (Vyshakh), not a coding task.
- **#6 multi-user concurrent editing / chronological attribution** — answered in prose, not built: today, multiple accounts CAN edit simultaneously, but autosave sends the whole `answers` blob per save, so concurrent edits from two different sessions risk last-write-wins with no per-field attribution. Needs a real design decision (field-level locking? operational-transform merge? just better conflict detection?) before building — flagged, not guessed at.
- **#8 shared "Impact ID" login for all VIC staff** — answered in prose: technically trivial (use one shared `VIC_ADMIN` account), but trades away per-person audit-trail attribution. Policy call for the client, not something to build without their decision.
