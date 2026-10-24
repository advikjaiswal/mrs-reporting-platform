import { prisma } from "@/lib/db/client";
import type { NotificationType, Role } from "@prisma/client";

/** PRD §19 — in-app notification center, DB-backed. */
export async function notify(entry: {
  userId: string;
  organisationId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) {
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
}

export async function notifyRoles(
  roles: Role[],
  entry: { organisationId?: string | null; type: NotificationType; title: string; message: string; link?: string }
) {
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
}

export async function notifyOrgPartners(
  organisationId: string,
  entry: { type: NotificationType; title: string; message: string; link?: string }
) {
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
}
