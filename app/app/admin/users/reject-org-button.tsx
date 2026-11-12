"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { rejectOrgAction } from "../actions";

/** Client follow-up — organisation self-registration's reject path. window.prompt() for the
 *  reason, consistent with this page's existing native-dialog style (ConfirmSubmitButton
 *  already uses window.confirm the same way) — no new UI dependency for one text field. */
export function RejectOrgButton({ orgId, orgName }: { orgId: string; orgName: string }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    const reason = window.prompt(`Why is "${orgName}"'s registration being rejected? This is shown to the organisation.`);
    if (reason === null) return; // cancelled
    if (!reason.trim()) {
      toast.error("A reason is required.");
      return;
    }
    startTransition(async () => {
      try {
        await rejectOrgAction(orgId, reason);
        toast.success("Organisation rejected", { description: "They'll see the reason on their status page." });
      } catch (e) {
        toast.error("Couldn't reject", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <Button size="sm" variant="destructive" onClick={handleClick} disabled={pending}>
      {pending ? "Rejecting…" : "Reject"}
    </Button>
  );
}
