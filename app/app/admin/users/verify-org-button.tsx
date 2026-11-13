"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { verifyOrgAction } from "../actions";

/** verifyOrgAction now returns {error} instead of throwing (see actions.ts's top comment) —
 *  this reads the result directly instead of relying on a plain <form action> + error.tsx,
 *  which in production only ever showed a redacted, unreadable message. */
export function VerifyOrgButton({ orgId }: { orgId: string }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await verifyOrgAction(orgId);
      if (result.error) toast.error("Couldn't verify", { description: result.error });
      else toast.success("Organisation verified");
    });
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick} disabled={pending}>
      {pending ? "Verifying…" : "Verify"}
    </Button>
  );
}
