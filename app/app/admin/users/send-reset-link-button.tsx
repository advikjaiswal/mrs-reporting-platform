"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendPasswordResetLinkAction } from "../actions";

/** "If a grantee loses access, it would be good to have an option from our end to send them
 *  a link to reset their password." Always surfaces the real link — copies it to the
 *  clipboard either way — since RESEND_API_KEY isn't configured yet in production and a
 *  silent "sent!" would be a lie (the email never leaves the server in that case). */
export function SendResetLinkButton({ userId }: { userId: string }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        const { link, email } = await sendPasswordResetLinkAction(userId, window.location.origin);
        await navigator.clipboard.writeText(link).catch(() => {});
        if (email.sent) {
          toast.success("Reset link emailed", { description: "Also copied to your clipboard as a backup." });
        } else {
          toast.success("Link copied to clipboard", { description: `Email wasn't sent (${email.reason}) — share this link with them directly.` });
        }
      } catch (e) {
        toast.error("Couldn't generate link", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick} disabled={pending}>
      <KeyRound className="size-3.5" />
      {pending ? "Generating…" : "Send reset link"}
    </Button>
  );
}
