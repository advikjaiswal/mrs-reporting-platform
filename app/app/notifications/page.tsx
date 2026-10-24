import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";
import { NotificationRow } from "./notification-row";
import { markAllReadAction } from "./actions";

export default async function NotificationsPage() {
  const session = await requireSessionOrRedirect();
  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      <Topbar
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
        actions={
          unreadCount > 0 ? (
            <form action={markAllReadAction}>
              <Button variant="outline" size="sm" type="submit">
                Mark all as read
              </Button>
            </form>
          ) : undefined
        }
      />
      <div className="mx-auto max-w-2xl space-y-2 p-6">
        {notifications.map((n) => (
          <NotificationRow
            key={n.id}
            id={n.id}
            title={n.title}
            message={n.message}
            link={n.link}
            read={n.read}
            createdAt={n.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          />
        ))}
        {notifications.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">No notifications yet.</p>}
      </div>
    </>
  );
}
