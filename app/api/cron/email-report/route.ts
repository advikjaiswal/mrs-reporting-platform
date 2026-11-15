import { NextResponse } from "next/server";
import { generateAndSendReportEmail } from "@/lib/report-email";

/**
 * Daily email digest of the full Annual Report dataset — the "you'll receive it on your
 * email" piece of checklist follow-up #9. Inactive until RESEND_API_KEY and
 * REPORT_EMAIL_RECIPIENTS are set (see lib/email.ts) — runs harmlessly and reports why it
 * didn't send rather than erroring, so wiring this into vercel.json's cron ahead of having
 * real credentials is safe. Same CRON_SECRET auth pattern as /api/cron/backup, including
 * the same fail-CLOSED fix (a missing secret used to mean no auth at all, not "unauthenticated
 * but harmless" — this route can be hit in a loop to burn Resend send quota the moment
 * credentials are live, so it deserves the same floor).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const origin = new URL(request.url).origin;
  const result = await generateAndSendReportEmail(origin);
  return NextResponse.json(result, { status: result.sent ? 200 : 202 });
}
