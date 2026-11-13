"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleUserActiveAction } from "../actions";

/** toggleUserActiveAction now returns {error} instead of throwing — see actions.ts's top
 *  comment on why a plain <form action> relying on error.tsx never actually worked in
 *  production for showing the real message. */
export function ToggleActiveButton({ userId, active, disabled }: { userId: string; active: boolean; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await toggleUserActiveAction(userId, !active);
      if (result.error) toast.error("Couldn't update account", { description: result.error });
      else toast.success(active ? "Account deactivated" : "Account reactivated");
    });
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick} disabled={pending || disabled}>
      {pending ? "Updating…" : active ? "Deactivate" : "Reactivate"}
    </Button>
  );
}
