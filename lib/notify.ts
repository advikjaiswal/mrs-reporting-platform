import { prisma } from "@/lib/db/client";
import type { NotificationType, Role } from "@prisma/client";

/**
 * PRD §19 — in-app notification center, DB-backed.
 *
 * /investigate finding — same reasoning as lib/audit.ts's logAudit: every caller of these
 * three functions runs them AFTER their own real write already succeeded (submitAction,
 * uploadAttachmentAction, returnSubmissionAction, ...). A transient failure here used to
 * throw past the caller and make a successful submission/upload look like a failure to the
 * end user. Caught and logged instead — notifying people is best-effort, the action it's
 * attached to is not.
 */
export async function notify(entry: {
  userId: string;
  organisationId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: entry.userId,
        organisationId: entry.organisationId ?? null,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        link: entry.link,
      },
    });
  } catch (error) {
    console.error("notify failed (non-fatal):", entry.type, entry.userId, error);
  }
}

export async function notifyRoles(
  roles: Role[],
  entry: { organisationId?: string | null; type: NotificationType; title: string; message: string; link?: string }
) {
  try {
    const users = await prisma.user.findMany({ where: { role: { in: roles }, active: true }, select: { id: true } });
    if (users.length === 0) return;
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        organisationId: entry.organisationId ?? null,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        link: entry.link,
      })),
    });
  } catch (error) {
    console.error("notifyRoles failed (non-fatal):", entry.type, roles, error);
  }
}

export async function notifyOrgPartners(
  organisationId: string,
  entry: { type: NotificationType; title: string; message: string; link?: string }
) {
  try {
    const users = await prisma.user.findMany({ where: { organisationId, role: "PARTNER_ORG", active: true }, select: { id: true } });
    if (users.length === 0) return;
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        organisationId,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        link: entry.link,
      })),
    });
  } catch (error) {
    console.error("notifyOrgPartners failed (non-fatal):", entry.type, organisationId, error);
  }
}
