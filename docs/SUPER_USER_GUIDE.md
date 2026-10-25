# Super User Guide — MRS Reporting Platform

For whoever holds the `SUPER_ADMIN` role. Covers everything a Super User can do day to day — form maintenance, org/user management, reviewing submissions, and handling a correction request.

## Sign in

`/login` — your account was seeded with role `SUPER_ADMIN`. If you're locked out after 5 wrong password attempts, wait 15 minutes and try again (checklist §7 brute-force protection — there's no manual unlock yet, it just expires).

## Form Builder (`/app/admin/forms`)

Every change here — a text edit, an added question, a removed section — publishes a **new version** of the form schema. The version you were editing is archived, never deleted or mutated: any organisation that already submitted under it keeps seeing exactly what they filled in, forever. Only brand-new drafts pick up your latest published version.

What you can edit per question:
- Label, help text, required / MCA-mandatory flags, word limit
- **Dropdown/radio/multi-select options** — comma-separated, in the same input as the label

What you can edit per section (click "Guidance panel content" to expand):
- What to include / what not to include / required evidence — one item per line
- Definitions — one per line, as `Term: definition`

What you can add/remove/reorder: whole sections, and whole questions within a section. There is **no** per-column editing inside a repeatable table (e.g. adding a new column to the SDG rows) — that still needs a code change, same as it did before this round.

**One real gotcha**: clicking "Add question" or "Add section" submits the whole page and triggers a full version publish + page reload. If you click a second button before that reload finishes, your second click can land on stale form state and silently fail to apply. Wait for the page to finish reloading between actions — don't rapid-fire multiple adds in a row.

## Organisations & verification (`/app/organisations`, `/app/admin/users`)

New organisations show as "Unverified" until a Super Admin verifies them from `/app/admin/users`. Partner Org accounts are created per-organisation with the seed pattern `admin@<slugwithoutdashes>.org` — change this via a direct DB update if you need a different scheme; there's no self-serve "create account" flow yet.

## Reviewing & returning submissions (`/app/compliance`, `/app/submissions`)

A submitted report is **locked** — the organisation cannot edit it further unless a Super Admin returns it for correction (sets status back to `RETURNED` with a reason, which the grantee sees as a banner on their form).

## Audit Log (`/app/admin/audit`)

Every publish, verification, login, draft save, and submission is recorded here with who/when/what. This is the first place to look if something looks wrong with a submission's history.

## Documents (`/app/documents`)

Shows every uploaded file across your access scope, with a running total of document count and storage used. Files are capped at 25 MB and must be PDF, image, video, Word, or Excel — anything else is rejected at upload time with a clear error. **Note:** the underlying Vercel Blob store is public-access (see `lib/blob.ts` for why) — the app's own UI never links to the raw file URL (everything goes through `/api/attachments/[id]`, which checks the viewer's organisation access), but a raw blob URL that leaked outside the app would still be fetchable by anyone who had it. Provisioning a private-access Blob store would close that gap; flagged, not yet done.

## Backups

A daily snapshot (JSON, not a binary Postgres dump — see `app/api/cron/backup/route.ts` for why) of every real table runs via Vercel Cron and lands in the same Blob store under `backups/`. It excludes password hashes. This is a recovery aid, not a replacement for Neon's own point-in-time recovery (check your Neon plan for what that actually covers).

## Health check

`GET /api/health` returns `200 {"status":"ok"}` when the app can reach the database, `500` otherwise. Point any uptime monitor (UptimeRobot, Better Uptime, Vercel's own monitoring, …) at this URL — none is configured yet, this just gives one something to watch.

## What's still a manual/code change, not a Super User setting

- Adding a new column to an existing repeatable table (e.g. a new SDG row field)
- Switching an organisation between reporting-period types (quarterly/half-yearly/annual) — the data model supports it, the UI doesn't expose it yet
- Anything in the "Scope decisions to confirm" section of the original pending-work checklist
