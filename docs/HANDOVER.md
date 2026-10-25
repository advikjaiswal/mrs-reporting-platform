# Handover — MRS Reporting Platform

Technical handover for whoever maintains this after the current build phase. For the Super User's day-to-day guide, see `SUPER_USER_GUIDE.md` in this same folder.

## Stack

- **Frontend/backend**: Next.js 16 (App Router, Turbopack), TypeScript, Tailwind v4, shadcn/ui, Recharts. Deployed on Vercel.
- **Database**: Neon Postgres (serverless), accessed via Prisma 7 with the `@prisma/adapter-neon` driver adapter. Schema lives in `prisma/schema.prisma`; there is **no migrations folder** — schema changes are applied with `npx prisma db push`, not `prisma migrate`. That's fine for a single-developer/early-stage project; if a second developer joins, switch to real migrations before anyone runs `db push` against production from an uncoordinated branch.
- **File storage**: Vercel Blob, standing in for the originally-specified Oracle Cloud Infrastructure Object Storage, which is **explicitly out of scope** for this build (client decision, confirmed early in this project).
- **Auth**: Auth.js (NextAuth v5), credentials provider, JWT sessions. `auth.config.ts` is the Edge-safe subset (used by `proxy.ts`/middleware); `auth.ts` is the full config with the Prisma-backed `authorize()` — don't let the DB-touching logic leak into the Edge-safe file, the Neon driver doesn't run on Edge.

## Environment variables

Pull the current set with `vercel env pull`. The ones that matter beyond the obvious `DATABASE_URL`/`DATABASE_URL_UNPOOLED`/`BLOB_READ_WRITE_TOKEN`:

- `CRON_SECRET` — **not yet set**. Without it, `/api/cron/backup` runs unauthenticated (anyone who finds the URL can trigger a backup write — not catastrophic, but not ideal). Set it in the Vercel project's environment variables, and Vercel's own Cron trigger will automatically send it as `Authorization: Bearer <value>`.
- `NEXTAUTH_SECRET` (or `AUTH_SECRET`) — must be set in production for JWT signing. Verify it's present before promoting a new environment.

## What's real vs. what's a known limitation

- **RBAC** is enforced server-side, not just in the UI — verified by direct-URL testing against out-of-scope organisations (404, not just a hidden link).
- **Form schema versioning** is real: every edit (text, add/remove/reorder section or question, or a Super Admin tier/options change) clones the active version, archives the old one, and publishes a new one. Existing submissions stay pinned to the version they were filled under via `Submission.schemaVersionId`.
- **File uploads are validated** (25 MB cap, allow-listed MIME types) but the Blob **store itself is public-access**, not private — see `lib/blob.ts`'s comment for why (the store was provisioned public; Vercel's `access: "private"` requires a store created private from the start). The app never links to a raw blob URL from its own UI (everything goes through `/api/attachments/[id]`, which re-checks the viewer's org access), but if a raw URL ever leaked outside the app, it would still be fetchable. Provisioning a dedicated private-access store would close this; not done yet.
- **Backups are a JSON data snapshot**, not a binary Postgres dump (no `pg_dump` binary available in a Vercel serverless function). Good enough to reconstruct the application's own records; not a substitute for Neon's point-in-time recovery on a paid Neon plan.
- **No OAuth, no SSO** — credentials-only, by design (keeps the stack provisionable without extra third-party app registrations).
- **No automated test suite.** All verification in this build phase was manual/live (browser automation + direct DB checks), not a CI-enforced regression suite.
- **No CSP (Content-Security-Policy) header.** Other baseline headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) are set in `next.config.ts`. A CSP needs its own pass — the Recharts/inline-style usage across the dashboard is broad enough that bolting one on casually risks silently breaking charts.

## Open scope decisions (from the client's own "Scope decisions to confirm" list — these are business calls, not something a developer can resolve unilaterally)

- Annual-only vs. quarterly/half-yearly reporting cadence (the data model already supports all three `ReportingPeriodType`s; only annual is wired into the UI)
- Saved custom dashboard views / cross-year trend charts — not built, no second year of data exists yet to chart against anyway
- Long-term data/document retention policy
- Oracle Cloud storage capacity and the plan for exceeding any free-tier ceiling, if/when Oracle is actually wired in to replace Vercel Blob
- Whether an independent third-party penetration test is required before go-live

## Testing-that-still-needs-a-human

End-to-end testing across all three grantee tiers with realistic multi-project data, a full OWASP Top 10 review (a partial pass was done this round — brute-force lockout, file-type/size validation, document-level RBAC, baseline security headers — but it was not exhaustive), and user acceptance testing with VIC/Rainmatter plus a real sample grantee organisation. None of these can be meaningfully substituted by automated agent testing.
