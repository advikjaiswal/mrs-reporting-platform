import { NextResponse } from "next/server";
import { put, list, del } from "@vercel/blob";
import { prisma } from "@/lib/db/client";

const RETENTION_DAYS = 30;

/**
 * Checklist §8 "Set up automated backups and recovery procedures." There's no pg_dump
 * binary available in a Vercel serverless function, so this isn't a binary Postgres
 * backup — it's a timestamped JSON snapshot of every table that holds real user data
 * (passwordHash and the password-reset token fields deliberately excluded — both are
 * bearer credentials, no different from a password itself, and have no place in a backup
 * file), written to the same Blob store the app already uses. Good enough to recover
 * submissions/orgs/audit history from if the database is ever lost; not a substitute for
 * Neon's own point-in-time recovery on paid plans.
 *
 * SECURITY NOTE (confirmed live — see lib/blob.ts for the full story): this store was
 * provisioned public-access and Vercel Blob does not support converting it to private —
 * `put(..., { access: "private" })` against this exact store throws "Cannot use private
 * access on a public store." So every backup file IS fetchable by anyone who has its
 * exact URL, same constraint as individual attachments. Three things keep that from
 * being a real-world problem: (1) `addRandomSuffix: true` means the URL isn't guessable
 * from the known 03:00 UTC cron schedule — originally missing here, now explicit rather
 * than relying on an undocumented-and-inconsistent SDK default; (2) the URL is no longer
 * returned in this route's own JSON response — it used to be, which was the actual leak:
 * anyone who ever saw a response from this endpoint (Vercel's own request logs, anything
 * touching the response in transit) got a direct link to a full dump of every
 * organisation's data, bypassing the RBAC-checked /api/attachments/[id] proxy entirely
 * for every uploaded document's blobUrl; (3) old backups are deleted after
 * RETENTION_DAYS, so the number of live "full database dump" URLs in existence doesn't
 * grow forever. None of this makes the store private — only provisioning a new
 * private-access store and migrating to it closes that gap for real.
 *
 * Wired into vercel.json's `crons` (daily, 03:00 UTC) — Vercel Cron sends `CRON_SECRET`
 * automatically once it's set as an env var, and this checks it explicitly rather than
 * trusting the request is really Vercel.
 *
 * /review finding (deep-dive pass) — this used to only check the secret `if (secret)` was
 * actually set, i.e. it FAILED OPEN: a deploy/preview environment that simply never had
 * `CRON_SECRET` configured served this route to anyone on the internet, no auth at all —
 * and this route's whole job is dumping every organisation's/user's/submission's/audit
 * log's data (minus password hashes/reset tokens) as JSON. Production has the var set
 * today (per CLAUDE.md), so this wasn't live exposed as deployed — but the code itself had
 * no floor, and a new preview/branch deployment missing the var would have silently been
 * wide open with no error to notice. Now fails CLOSED: a missing secret is a 500, not an
 * open door.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [organisations, users, programmes, reportingPeriods, submissions, attachments, formSchemaVersions, auditLogs] = await Promise.all([
    prisma.organisation.findMany(),
    prisma.user.findMany({ omit: { passwordHash: true, resetToken: true, resetTokenExpiresAt: true } }),
    prisma.programme.findMany(),
    prisma.reportingPeriod.findMany(),
    prisma.submission.findMany(),
    prisma.attachment.findMany(),
    prisma.formSchemaVersion.findMany({ include: { sections: { include: { questions: true } } } }),
    prisma.auditLog.findMany(),
  ]);

  const snapshot = {
    takenAt: new Date().toISOString(),
    organisations,
    users,
    programmes,
    reportingPeriods,
    submissions,
    attachments,
    formSchemaVersions,
    auditLogs,
  };

  await put(`backups/${snapshot.takenAt}.json`, JSON.stringify(snapshot), { access: "public", contentType: "application/json", addRandomSuffix: true });

  // Retention — an indefinitely-growing pile of public "full database dump" URLs is its
  // own risk even with random suffixes, so old ones are removed. Best-effort: a failure
  // here should never fail the backup that just succeeded above.
  let deletedCount = 0;
  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const { blobs } = await list({ prefix: "backups/" });
    const stale = blobs.filter((b) => b.uploadedAt < cutoff).map((b) => b.url);
    if (stale.length > 0) {
      await del(stale);
      deletedCount = stale.length;
    }
  } catch {
    // Non-fatal — next day's run will catch up on retention.
  }

  return NextResponse.json({
    ok: true,
    takenAt: snapshot.takenAt,
    counts: { organisations: organisations.length, users: users.length, submissions: submissions.length, attachments: attachments.length, auditLogs: auditLogs.length },
    retention: { deletedCount },
  });
}
