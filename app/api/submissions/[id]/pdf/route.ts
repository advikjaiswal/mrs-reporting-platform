import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canAccessOrg } from "@/lib/authz/scope";
import { renderSubmissionPdf } from "@/lib/submission-pdf";

/** "Download the whole report" (checklist follow-up) — a full, readable PDF of one Annual
 *  Report submission, RBAC-checked the same way every other submission-scoped route is. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let session;
  try {
    session = await requireSessionOrThrow();
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      organisation: true,
      reportingPeriod: true,
      submittedBy: { select: { name: true } },
      schemaVersion: { include: { sections: { orderBy: { order: "asc" }, include: { questions: { orderBy: { order: "asc" } } } } } },
    },
  });
  if (!submission) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessOrg(session.user, submission.organisation)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const origin = new URL(request.url).origin;
  const pdfBuffer = await renderSubmissionPdf(submission, origin);
  const filename = `${submission.organisation.name.replace(/[^a-z0-9]+/gi, "-")}-Annual-Report-${submission.reportingPeriod.label.replace(/[^a-z0-9]+/gi, "-")}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
