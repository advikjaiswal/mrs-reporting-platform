import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/db/client";

/**
 * Checklist §8 "Set up automated backups and recovery procedures." There's no pg_dump
 * binary available in a Vercel serverless function, so this isn't a binary Postgres
 * backup — it's a timestamped JSON snapshot of every table that holds real user data
 * (passwordHash deliberately excluded), written to the same Blob store the app already
 * uses. Good enough to recover submissions/orgs/audit history from if the database is
 * ever lost; not a substitute for Neon's own point-in-time recovery on paid plans.
 *
 * Wired into vercel.json's `crons` (daily, 03:00 UTC) — Vercel Cron only fires for a
 * deployed project, and only authenticates the request if CRON_SECRET is set as an env
 * var, so this checks for it explicitly rather than trusting the request is really Vercel.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [organisations, users, programmes, reportingPeriods, submissions, attachments, formSchemaVersions, auditLogs] = await Promise.all([
    prisma.organisation.findMany(),
    prisma.user.findMany({ omit: { passwordHash: true } }),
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

  const blob = await put(`backups/${snapshot.takenAt}.json`, JSON.stringify(snapshot), { access: "public", contentType: "application/json" });

  return NextResponse.json({ ok: true, takenAt: snapshot.takenAt, url: blob.url, counts: { organisations: organisations.length, users: users.length, submissions: submissions.length, attachments: attachments.length, auditLogs: auditLogs.length } });
}
