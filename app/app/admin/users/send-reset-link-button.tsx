"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendPasswordResetLinkAction } from "../actions";

/** "If a grantee loses access, it would be good to have an option from our end to send them
 *  a link to reset their password." Always surfaces the real link — copies it to the
 *  clipboard either way — since RESEND_API_KEY isn't configured yet in production and a
 *  silent "sent!" would be a lie (the email never leaves the server in that case).
 *
 *  sendPasswordResetLinkAction now returns {error} instead of throwing — a caught exception
 *  here would have shown the same production-redacted message every other throwing action in
 *  this app did (see app/app/admin/actions.ts's top comment). */
export function SendResetLinkButton({ userId }: { userId: string }) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await sendPasswordResetLinkAction(userId, window.location.origin);
      if (result.error || !result.link || !result.email) {
        toast.error("Couldn't generate link", { description: result.error ?? "Unknown error." });
        return;
      }
      await navigator.clipboard.writeText(result.link).catch(() => {});
      const priorLinkWarning = result.invalidatedPriorLink
        ? " Note: this replaces any reset link already sent to them earlier — only THIS new link will work, so if you already shared one, send this one again."
        : "";
      if (result.email.sent) {
        toast.success("Reset link emailed", { description: `Also copied to your clipboard as a backup.${priorLinkWarning}` });
      } else {
        toast.success("Link copied to clipboard", { description: `Email wasn't sent (${result.email.reason}) — share this link with them directly.${priorLinkWarning}` });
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
