import { NextResponse } from "next/server";
import { generateAndSendReportEmail } from "@/lib/report-email";

/**
 * Daily email digest of the full Annual Report dataset — the "you'll receive it on your
 * email" piece of checklist follow-up #9. Inactive until RESEND_API_KEY and
 * REPORT_EMAIL_RECIPIENTS are set (see lib/email.ts) — runs harmlessly and reports why it
 * didn't send rather than erroring, so wiring this into vercel.json's cron ahead of having
 * real credentials is safe. Same CRON_SECRET auth pattern as /api/cron/backup.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const origin = new URL(request.url).origin;
  const result = await generateAndSendReportEmail(origin);
  return NextResponse.json(result, { status: result.sent ? 200 : 202 });
}
