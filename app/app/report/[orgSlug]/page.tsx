import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { canAccessOrg, canEditOrg } from "@/lib/authz/scope";
import { getActiveSchemaVersion, getSchemaVersionById, toFormSections, toFormGuidance } from "@/lib/data/forms";
import { CURRENT_FY_LABEL, getScopedOrgBySlug } from "@/lib/data/organisations";
import { RealAnnualReportForm } from "@/components/form/real-annual-report-form";
import { saveDraftAction, submitAction, uploadAttachmentAction } from "./actions";
import type { AllAnswers } from "@/lib/submission-storage";

export default async function RealReportPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const session = await requireSessionOrRedirect();
  const { orgSlug } = await params;

  const org = await prisma.organisation.findUnique({ where: { slug: orgSlug } });
  if (!org || !canAccessOrg(session.user, org)) notFound();

  const period = await prisma.reportingPeriod.findFirst({ where: { label: CURRENT_FY_LABEL } });
  if (!period) throw new Error(`Reporting period "${CURRENT_FY_LABEL}" is not configured.`);

  const existing = await prisma.submission.findUnique({
    where: { organisationId_reportingPeriodId: { organisationId: org.id, reportingPeriodId: period.id } },
  });

  // A submission keeps rendering against the schema it was filled under (PRD
  // §6.2) — only a brand-new, unsaved draft uses the currently-active one.
  const schemaVersion = existing ? await getSchemaVersionById(existing.schemaVersionId) : await getActiveSchemaVersion();
  if (!schemaVersion) throw new Error("No published form schema is available.");

  const sections = toFormSections(schemaVersion);
  const guidance = toFormGuidance(schemaVersion);
  const canEdit = canEditOrg(session.user, org);

  // Tier (checklist §1) must be knowable even before this draft's own a1.cumulativeGrantReceived
  // is filled in, so it falls back to the figure from the org's latest submitted answers.
  const orgSummary = await getScopedOrgBySlug(session.user, orgSlug);
  const fallbackGrantReceived = orgSummary?.org.grant.cumulativeReceived ?? 0;

  const boundSave = saveDraftAction.bind(null, org.id, period.id, schemaVersion.id, existing?.id);
  const boundSubmit = submitAction.bind(null, org.id, period.id, schemaVersion.id, existing?.id);
  const boundUpload = uploadAttachmentAction.bind(null, org.id, period.id);

  return (
    <RealAnnualReportForm
      orgSlug={org.slug}
      sections={sections}
      guidance={guidance}
      initialAnswers={(existing?.answers as AllAnswers) ?? {}}
      initialStatus={existing?.status ?? "NOT_STARTED"}
      returnReason={existing?.returnReason}
      canEdit={canEdit}
      saveDraft={boundSave}
      submit={boundSubmit}
      uploadFile={boundUpload}
      fallbackGrantReceived={fallbackGrantReceived}
    />
  );
}
