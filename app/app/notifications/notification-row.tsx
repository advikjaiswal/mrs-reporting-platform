"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { markReadAction } from "./actions";

export function NotificationRow({
  id,
  title,
  message,
  link,
  read,
  createdAt,
}: {
  id: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function handleClick() {
    if (!read) startTransition(() => markReadAction(id));
    if (link) router.push(link);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border border-border p-3.5 text-left transition-colors hover:bg-muted/50",
        !read && "bg-primary/5"
      )}
    >
      <div className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full", read ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary")}>
        <Bell className="size-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {!read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
        <p className="mt-1 text-[11px] text-muted-foreground/70">{createdAt}</p>
      </div>
    </button>
  );
}
