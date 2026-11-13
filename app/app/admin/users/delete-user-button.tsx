"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteUserAction } from "../actions";

/** deleteUserAction now returns {error} instead of throwing — see actions.ts's top comment.
 *  A plain window.confirm is still fine here (unlike org delete) — a single account, with
 *  the same existing safe-by-default refusal behavior unchanged, just a real error message
 *  surfacing now instead of a redacted React error. */
export function DeleteUserButton({ userId, userName, force = false, disabled }: { userId: string; userName: string; force?: boolean; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();

  const confirmText = force
    ? `Force-delete ${userName}'s account? This permanently erases their audit history and uploaded documents too, not just the account. Only do this for test/garbage data — use it to clean up an account the normal Delete refuses.`
    : `Permanently delete ${userName}'s account? This can't be undone. If this account has any login history or uploaded documents, the deletion will be refused so that history isn't lost — deactivate it instead in that case.`;

  function handleClick() {
    if (!window.confirm(confirmText)) return;
    startTransition(async () => {
      const result = await deleteUserAction(userId, force);
      if (result.error) toast.error("Couldn't delete", { description: result.error });
      else toast.success(`${userName}'s account deleted`);
    });
  }

  return (
    <Button size="sm" variant="destructive" onClick={handleClick} disabled={pending || disabled}>
      {pending ? "Deleting…" : force ? "Force delete" : "Delete"}
    </Button>
  );
}
