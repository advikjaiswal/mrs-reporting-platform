import { requireSessionOrThrow } from "@/lib/authz/session";
import { orgScopeWhere } from "@/lib/authz/scope";
import { prisma } from "@/lib/db/client";
import { toCsv, csvResponse } from "@/lib/csv";

export async function GET() {
  const session = await requireSessionOrThrow();
  const submissions = await prisma.submission.findMany({
    where: { organisation: orgScopeWhere(session.user) },
    include: { organisation: { select: { name: true } }, reportingPeriod: true, submittedBy: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });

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
