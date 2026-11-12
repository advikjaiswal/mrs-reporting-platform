import { prisma } from "@/lib/db/client";
import type { AuditAction, Prisma } from "@prisma/client";

/**
 * PRD §13 — single write-interceptor for the audit trail. Every mutating
 * Server Action calls this (never writes AuditLog rows itself), so there is
 * one place that decides the shape of an audit entry and no mutation can
 * accidentally skip logging. Records are append-only — no update/delete
 * helper exists on purpose.
 *
 * /investigate finding — this always runs AFTER the real write it's logging (e.g.
 * submitAction's prisma.submission.upsert already succeeded by the time this is called), but
 * had no error isolation of its own. A transient failure here (a dropped connection — this
 * session hit exactly that against Neon, twice, earlier today) would throw past the caller,
 * making a genuinely successful submission/upload/edit look like a failure to the end user —
 * the single worst place for a false negative in the entire app (a grantee submitting their
 * Annual Report, told it failed, when it didn't). Caught and logged here instead: the real
 * action's success is never held hostage by this best-effort side effect. console.error, not
 * silent — there's no error-tracking integration yet (a separate, already-flagged gap), so
 * Vercel's function logs are what ops visibility there is right now.
 */
export async function logAudit(entry: {
  actorId: string;
  organisationId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        organisationId: entry.organisationId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: entry.before ?? undefined,
        after: entry.after ?? undefined,
      },
    });
  } catch (error) {
    console.error("logAudit failed (non-fatal — the action it was logging already completed):", entry.action, entry.entityType, entry.entityId, error);
  }
}
