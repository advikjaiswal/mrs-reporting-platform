import { requireSessionOrThrow } from "@/lib/authz/session";
import { orgScopeWhere } from "@/lib/authz/scope";
import { prisma } from "@/lib/db/client";
import { ANSWER_COLUMNS, submissionAnswerRows } from "@/lib/submission-export";
import { toCsv, csvResponse } from "@/lib/csv";

export async function GET(request: Request) {
  let session;
  try { session = await requireSessionOrThrow(); }
  catch { return Response.json({ error: "Not authenticated" }, { status: 401 }); }
  const params = new URL(request.url).searchParams;
  const submissionId = params.get("submissionId");
  const answerExport = params.get("view") === "answers";
  const orgsParam = params.get("orgs");
  const orgSlugs = orgsParam ? orgsParam.split(",") : null;
  const submissions = await prisma.submission.findMany({
    where: {
      organisation: { ...orgScopeWhere(session.user), ...(orgSlugs ? { slug: { in: orgSlugs } } : {}) },
      ...(submissionId ? { id: submissionId } : {}),
    },
    include: { organisation: { select: { name: true, slug: true } }, reportingPeriod: true, submittedBy: { select: { name: true } }, schemaVersion: { include: { sections: { orderBy: { order: "asc" }, include: { questions: { orderBy: { order: "asc" } } } } } } },
    orderBy: { updatedAt: "desc" },
  });

  if (submissionId && submissions.length === 0) return Response.json({ error: "Not found" }, { status: 404 });
  if (answerExport) {
    return csvResponse(`submission-answers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(submissions.flatMap(submissionAnswerRows), ANSWER_COLUMNS));
  }

  const csv = toCsv(
    submissions.map((s) => ({
      organisation: s.organisation.name,
      period: s.reportingPeriod.label,
      status: s.status,
      submittedBy: s.submittedBy?.name ?? "",
      submittedAt: s.submittedAt ? s.submittedAt.toISOString().slice(0, 10) : "",
      updatedAt: s.updatedAt.toISOString().slice(0, 10),
    })),
    [
      { key: "organisation", label: "Organisation" },
      { key: "period", label: "Reporting Period" },
      { key: "status", label: "Status" },
      { key: "submittedBy", label: "Submitted By" },
      { key: "submittedAt", label: "Submitted On" },
      { key: "updatedAt", label: "Last Updated" },
    ]
  );

  return csvResponse(`submissions-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}
