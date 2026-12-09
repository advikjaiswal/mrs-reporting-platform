import { requireSessionOrThrow } from "@/lib/authz/session";
import { orgScopeWhere } from "@/lib/authz/scope";
import { prisma } from "@/lib/db/client";
import { getActiveSchemaVersion } from "@/lib/data/forms";
import { wideColumnsForSchema, submissionToWideRow, buildExtraTableSheets } from "@/lib/submission-export";
import { toCsv, csvResponse } from "@/lib/csv";
import { toMultiSheetXlsxBuffer, xlsxResponse } from "@/lib/xlsx-export";

export async function GET(request: Request) {
  let session;
  try {
    session = await requireSessionOrThrow();
  } catch {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }
  const url = new URL(request.url);
  const params = url.searchParams;
  const submissionId = params.get("submissionId");
  const orgsParam = params.get("orgs");
  const orgSlugs = orgsParam ? orgsParam.split(",") : null;
  const submissions = await prisma.submission.findMany({
    where: {
      organisation: { ...orgScopeWhere(session.user), ...(orgSlugs ? { slug: { in: orgSlugs } } : {}) },
      ...(submissionId ? { id: submissionId } : {}),
    },
    include: {
      organisation: { select: { name: true, slug: true } },
      reportingPeriod: true,
      submittedBy: { select: { name: true } },
      schemaVersion: { include: { sections: { orderBy: { order: "asc" }, include: { questions: { orderBy: { order: "asc" } } } } } },
    },
    orderBy: { updatedAt: "desc" },
  });

  if (submissionId && submissions.length === 0) return Response.json({ error: "Not found" }, { status: 404 });

  // Wide format (checklist "CSV export structure"): one row per submission, one column per
  // question, headers carry the same "1a", "2d" question numbers shown in the live form.
  // Columns come from the currently-active schema so the sheet always has full, current
  // coverage; a submission pinned to an older version just leaves any now-renamed/removed
  // question's cell blank rather than misaligning the whole row.
  const activeSchema = await getActiveSchemaVersion();
  const columns = activeSchema ? wideColumnsForSchema(activeSchema) : [];
  const rows = submissions.map((s) => submissionToWideRow(s, url.origin));
  const today = new Date().toISOString().slice(0, 10);

  // Review item #9 — CSV and XLSX. XLSX additionally gets one real sheet per repeatable-table
  // question (Section 4 Output, Section 12 Risk & Mitigation, etc.) with one genuine row per
  // table entry, since a single wide cell can't show one-to-many table data in table form —
  // see lib/submission-export.ts's buildExtraTableSheets. CSV is a single flat file and keeps
  // the "Submissions" sheet's readable-text cell (one labeled line per row) as its only option.
  if (params.get("format") === "xlsx") {
    const extraSheets = buildExtraTableSheets(submissions, url.origin);
    const sheets = [{ name: "Submissions", columns, rows }, ...extraSheets];
    return xlsxResponse(`annual-report-data-${today}.xlsx`, await toMultiSheetXlsxBuffer(sheets));
  }
  return csvResponse(`annual-report-data-${today}.csv`, toCsv(rows, columns));
}
