import { prisma } from "./db/client";
import { getActiveSchemaVersion } from "./data/forms";
import { wideColumnsForSchema, submissionToWideRow } from "./submission-export";
import { toCsv } from "./csv";
import { sendReportEmail, type SendReportEmailResult } from "./email";

/**
 * Generates the full, portfolio-wide Answers CSV (every organisation, every submission — no
 * RBAC filtering, since this is a server-to-server/admin digest, not a user-facing download)
 * and emails it as an attachment. Shared by the daily cron (app/api/cron/email-report) and
 * the manual "Send now" admin action, so both always produce the exact same file.
 */
export async function generateAndSendReportEmail(origin: string): Promise<SendReportEmailResult & { submissionCount: number }> {
  const [activeSchema, submissions] = await Promise.all([
    getActiveSchemaVersion(),
    prisma.submission.findMany({
      include: {
        organisation: { select: { name: true, slug: true } },
        reportingPeriod: true,
        submittedBy: { select: { name: true } },
        schemaVersion: { include: { sections: { orderBy: { order: "asc" }, include: { questions: { orderBy: { order: "asc" } } } } } },
      },
      orderBy: { organisation: { name: "asc" } },
    }),
  ]);

  const columns = activeSchema ? wideColumnsForSchema(activeSchema) : [];
  const rows = submissions.map((s) => submissionToWideRow(s, origin));
  const csv = toCsv(rows, columns);
  const today = new Date().toISOString().slice(0, 10);

  const result = await sendReportEmail({
    subject: `MRS Reporting Platform — Annual Report Data (${today})`,
    html: `
      <p>Attached is the full, current Annual Report dataset — every organisation's submission, one row each, one column per question.</p>
      <p><strong>${submissions.length}</strong> submission${submissions.length === 1 ? "" : "s"} included as of ${today}.</p>
      <p style="color:#888;font-size:12px">Automated from the MRS Reporting Platform. This file may contain organisation-sensitive data — handle accordingly.</p>
    `,
    attachments: [{ filename: `annual-report-data-${today}.csv`, content: Buffer.from(`﻿${csv}`, "utf-8") }],
  });

  return { ...result, submissionCount: submissions.length };
}
