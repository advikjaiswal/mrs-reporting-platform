"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendReportEmailNowAction } from "@/app/app/admin/actions";

/**
 * Lets a Super Admin confirm the Resend email pipeline is actually working — right API key,
 * verified sending domain, correct recipients — without waiting for the daily 05:00 UTC cron.
 * `configured` is computed server-side from env vars actually being set (lib/email.ts has the
 * real send-time check too; this is just so the button honestly says "not configured yet"
 * instead of silently failing when clicked before credentials exist).
 */
export function ReportEmailCard({ configured, recipients }: { configured: boolean; recipients: string[] }) {
  const [pending, startTransition] = useTransition();

  function handleSendNow() {
    startTransition(async () => {
      try {
        const result = await sendReportEmailNowAction(window.location.origin);
        if (result.sent) {
          toast.success("Report email sent", { description: `${result.submissionCount} submission(s) included.` });
        } else {
          toast.error("Not sent", { description: result.reason });
        }
      } catch (e) {
        toast.error("Couldn't send", { description: e instanceof Error ? e.message : "Unknown error." });
      }
    });
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Mail className="size-4" />
        Daily Report Email
      </div>
      <p className="mb-1 text-xs text-muted-foreground">
        Sends the full Annual Report dataset (every organisation, one CSV) daily at 05:00 UTC, and whenever triggered manually below.
      </p>
      <p className="mb-3 text-xs text-muted-foreground">
        Status:{" "}
        {configured ? (
          <span className="text-[#0ca30c]">
            Configured — sending to {recipients.length} recipient{recipients.length === 1 ? "" : "s"} ({recipients.join(", ")})
          </span>
        ) : (
          <span className="text-amber-600">Not configured yet — set RESEND_API_KEY and REPORT_EMAIL_RECIPIENTS in Vercel&apos;s environment variables.</span>
        )}
      </p>
      <Button size="sm" variant="outline" onClick={handleSendNow} disabled={pending}>
        <Send className="size-3.5" />
        {pending ? "Sending…" : "Send Now"}
      </Button>
    </div>
  );
}
