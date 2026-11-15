"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";

/**
 * /review finding (deep-dive pass) — neither action caught its own requireSessionOrThrow(),
 * and both are fired fire-and-forget from a plain startTransition() with no result ever read
 * (notification-row.tsx, page.tsx) — there's no `{error}` contract for a caller to check even
 * if one were returned. Marking a notification read is best-effort UI sugar, same reasoning as
 * lib/notify.ts's own "notifying people is best-effort, the action it's attached to is not" —
 * so a transient failure (or the H1 deactivation-mid-session race) should never surface an
 * error boundary over something this inconsequential. Caught and logged instead, matching
 * lib/audit.ts's/lib/notify.ts's own non-fatal pattern.
 */
export async function markReadAction(notificationId: string) {
  try {
    const session = await requireSessionOrThrow();
    await prisma.notification.updateMany({ where: { id: notificationId, userId: session.user.id }, data: { read: true } });
    revalidatePath("/app/notifications");
  } catch (error) {
    console.error("markReadAction failed (non-fatal):", notificationId, error);
  }
}

export async function markAllReadAction() {
  try {
    const session = await requireSessionOrThrow();
    await prisma.notification.updateMany({ where: { userId: session.user.id, read: false }, data: { read: true } });
    revalidatePath("/app/notifications");
  } catch (error) {
    console.error("markAllReadAction failed (non-fatal):", error);
  }
}
