"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";

export async function markReadAction(notificationId: string) {
  const session = await requireSessionOrThrow();
  await prisma.notification.updateMany({ where: { id: notificationId, userId: session.user.id }, data: { read: true } });
  revalidatePath("/app/notifications");
}

export async function markAllReadAction() {
  const session = await requireSessionOrThrow();
  await prisma.notification.updateMany({ where: { userId: session.user.id, read: false }, data: { read: true } });
  revalidatePath("/app/notifications");
}
