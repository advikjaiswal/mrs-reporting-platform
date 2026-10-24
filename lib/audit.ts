import { prisma } from "@/lib/db/client";
import type { AuditAction, Prisma } from "@prisma/client";

/**
 * PRD §13 — single write-interceptor for the audit trail. Every mutating
 * Server Action calls this (never writes AuditLog rows itself), so there is
 * one place that decides the shape of an audit entry and no mutation can
 * accidentally skip logging. Records are append-only — no update/delete
 * helper exists on purpose.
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
}
