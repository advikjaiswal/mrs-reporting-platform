"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { canEditOrg } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { notifyRoles, notifyOrgPartners } from "@/lib/notify";
import { uploadDocument } from "@/lib/blob";
import { protectCompletedSections } from "@/lib/submission-locking";
import { sectionKeyFromCode } from "@/lib/data/forms";

type Answers = Record<string, Record<string, unknown>>;
type Completion = Record<string, string>;

/**
 * /investigate finding — every action below used to let assertEditable's throw (or its own)
 * reach the caller uncaught. Next.js redacts a thrown Server Action error's real message in
 * PRODUCTION BUILDS ONLY, same root cause as the "Minified React error #441" delete bug fixed
 * in app/app/admin/actions.ts — except this file is the actual Annual Report save/submit/
 * upload path every Partner Org uses, so it's live for every grantee, not just admins. Fixed
 * the same way: every exported action returns {error} instead of throwing; assertEditable
 * itself still throws (internal guard), caught by each caller below.
 *
 * /review finding (deep-dive pass) — this used to take a client-suppliable `submissionId` and
 * fetch `existing` by that ID alone, with no check that the submission actually belonged to
 * `orgId`. `protectCompletedSections` (lib/submission-locking.ts) then copies `existing`'s
 * answers for every section it finds marked "Completed" into the data that gets written back
 * — so a caller that could get a different org's submissionId past this point would have that
 * OTHER org's confidential answers copied into its own submission (and then rendered straight
 * back to them on the next page load): a cross-tenant IDOR, not just a lookup bug. The one
 * real call site (app/app/report/[orgSlug]/page.tsx) always derives this ID itself server-side
 * from the viewer's own already-authorized org+period, so it wasn't reachable through the
 * shipped UI today — but the function itself had no ownership check, which is exactly the kind
 * of landmine PRD §14.3 ("not merely the UI") exists to rule out. Fixed by never trusting an
 * externally-supplied submission id at all: `existing` is now always looked up by the same
 * `{orgId, periodId}` composite key the upsert itself writes to, so there is no longer any ID
 * to pass in that could resolve to a different organisation's row.
 */
async function assertEditable(orgId: string, periodId: string) {
  const session = await requireSessionOrThrow();
  const org = await prisma.organisation.findUnique({ where: { id: orgId } });
  if (!org) throw new Error("Organisation not found.");
  if (!canEditOrg(session.user, org)) throw new Error("Forbidden: you cannot edit this organisation's report.");

  const existing = await prisma.submission.findUnique({
    where: { organisationId_reportingPeriodId: { organisationId: orgId, reportingPeriodId: periodId } },
  });
  if (existing && existing.status === "LOCKED") {
    throw new Error("This report has been fully locked by a Super Admin and cannot be edited.");
  }
  return { session, org, existing };
}

/** Mirrors `isLockableSection` in components/form/real-annual-report-form.tsx — see that
 *  file's doc comment for the full story (live-reported bug, 2026-12-02: "Appendix: Supporting
 *  Documents" was getting locked after one optional file upload, blocking every further
 *  upload). Must stay in sync with the client's copy: a section only becomes non-lockable when
 *  it has no required/mcaMandatory question AND more than half its questions are type "file" —
 *  checked live against production, every section except "MCA/CSR Compliance Summary" has zero
 *  required/mcaMandatory questions, so "no required field" alone would disable locking almost
 *  everywhere, not just this one section. Queried fresh every save (not cached), so this
 *  self-corrects any submission already wrongly marked Completed — no backfill needed. Only
 *  called when `existing` is SUBMITTED — protectCompletedSections is a no-op otherwise anyway. */
async function getNonLockableSectionIds(schemaVersionId: string): Promise<Set<string>> {
  const sections = await prisma.formSectionDef.findMany({
    where: { schemaVersionId },
    select: { code: true, questions: { select: { type: true, required: true, mcaMandatory: true } } },
  });
  // `sectionCompletion`/`answers` are keyed by "a"+code (sectionKeyFromCode), never the raw
  // FormSectionDef cuid — see lib/data/forms.ts's own warning not to re-derive this inline.
  return new Set(
    sections
      .filter((s) => {
        if (s.questions.some((q) => q.required || q.mcaMandatory)) return false;
        const fileFieldCount = s.questions.filter((q) => q.type === "file").length;
        return fileFieldCount * 2 > s.questions.length;
      })
      .map((s) => sectionKeyFromCode(s.code))
  );
}

// Checklist #4/#5 follow-up — "locking filled section is fine but unfilled section should be
// editable and submittable for organisations." A SUBMITTED report is no longer locked
// all-or-nothing: a section that was already "Completed" at submission time stays locked
// (the authoritative server copy is restored over whatever the client sent, so a stale/
// tampered client can never change a completed section); any section that was still
// Pending/Partial stays open for the organisation to keep filling in and saving — no Super
// Admin "return for correction" needed just to finish what was never done. A Super Admin can
// still fully lock a report (status LOCKED, see above) or reopen an already-completed section
// via returnSubmissionAction when something genuinely needs correcting.
// Implementation + tests: lib/submission-locking.ts (pulled out of this "use server" file,
// which can only export async functions, so the sync core logic couldn't be unit-tested here).

export async function saveDraftAction(
  orgId: string,
  periodId: string,
  schemaVersionId: string,
  answers: Answers,
  sectionCompletion: Completion
): Promise<{ submissionId?: string; error?: string }> {
  try {
    const { session, org, existing } = await assertEditable(orgId, periodId);
    const nonLockableSectionIds = existing?.status === "SUBMITTED" ? await getNonLockableSectionIds(existing.schemaVersionId) : undefined;
    const protectedData = protectCompletedSections(answers, sectionCompletion, existing, nonLockableSectionIds);
    // A SUBMITTED report saving further progress on its still-open sections stays SUBMITTED —
    // only a brand-new or previously-RETURNED draft moves to DRAFT on save.
    const nextStatus = existing?.status === "SUBMITTED" ? "SUBMITTED" : "DRAFT";

    const submission = await prisma.submission.upsert({
      where: { organisationId_reportingPeriodId: { organisationId: orgId, reportingPeriodId: periodId } },
      update: { answers: protectedData.answers as Prisma.InputJsonValue, sectionCompletion: protectedData.completion as Prisma.InputJsonValue, status: nextStatus },
      create: { organisationId: orgId, reportingPeriodId: periodId, schemaVersionId, answers: answers as Prisma.InputJsonValue, sectionCompletion: sectionCompletion as Prisma.InputJsonValue, status: "DRAFT" },
    });

    await logAudit({
      actorId: session.user.id,
      organisationId: orgId,
      action: "DATA_EDIT",
      entityType: "Submission",
      entityId: submission.id,
    });
    await notifyOrgPartners(orgId, {
      type: "DRAFT_SAVED",
      title: "Draft saved",
      message: `The ${org.name} Annual Report draft was saved by ${session.user.name ?? session.user.email}.`,
      link: `/app/report/${org.slug}`,
    });

    revalidatePath(`/app/report/${org.slug}`);
    return { submissionId: submission.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't save the draft." };
  }
}

export async function submitAction(
  orgId: string,
  periodId: string,
  schemaVersionId: string,
  answers: Answers,
  sectionCompletion: Completion
): Promise<{ submissionId?: string; error?: string }> {
  try {
    const { session, org, existing } = await assertEditable(orgId, periodId);
    const nonLockableSectionIds = existing?.status === "SUBMITTED" ? await getNonLockableSectionIds(existing.schemaVersionId) : undefined;
    const protectedData = protectCompletedSections(answers, sectionCompletion, existing, nonLockableSectionIds);
    // The original submission timestamp is preserved when finishing up previously-open
    // sections on an already-SUBMITTED report — this is "submit the rest", not a fresh submission.
    const submittedAt = existing?.status === "SUBMITTED" && existing.submittedAt ? existing.submittedAt : new Date();

    const submission = await prisma.submission.upsert({
      where: { organisationId_reportingPeriodId: { organisationId: orgId, reportingPeriodId: periodId } },
      update: {
        answers: protectedData.answers as Prisma.InputJsonValue,
        sectionCompletion: protectedData.completion as Prisma.InputJsonValue,
        status: "SUBMITTED",
        submittedAt,
        submittedById: session.user.id,
        returnReason: null,
      },
      create: {
        organisationId: orgId,
        reportingPeriodId: periodId,
        schemaVersionId,
        answers: answers as Prisma.InputJsonValue,
        sectionCompletion: sectionCompletion as Prisma.InputJsonValue,
        status: "SUBMITTED",
        submittedAt: new Date(),
        submittedById: session.user.id,
      },
    });

    await logAudit({ actorId: session.user.id, organisationId: orgId, action: "SUBMIT", entityType: "Submission", entityId: submission.id });
    await notifyRoles(["SUPER_ADMIN", "VIC_ADMIN", "ZBL", "RMF"], {
      organisationId: orgId,
      type: "SUBMISSION_COMPLETED",
      title: "Annual Report submitted",
      message: `${org.name} submitted their Annual Report.`,
      link: `/app/organisations/${org.slug}`,
    });

    revalidatePath(`/app/report/${org.slug}`);
    revalidatePath(`/app/organisations/${org.slug}`);
    revalidatePath("/app/portfolio");
    return { submissionId: submission.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't submit the report." };
  }
}

/** Super Admin only — reopens a submitted/locked report for editing (PRD §10's "configurable" post-submission workflow). */
export async function returnSubmissionAction(submissionId: string, reason: string): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    if (session.user.role !== "SUPER_ADMIN") throw new Error("Forbidden: only a Super Admin can return a submission for correction.");

    const submission = await prisma.submission.update({
      where: { id: submissionId },
      data: { status: "RETURNED", returnReason: reason },
      include: { organisation: true },
    });

    await logAudit({ actorId: session.user.id, organisationId: submission.organisationId, action: "SUBMISSION_RETURN", entityType: "Submission", entityId: submission.id, after: { reason } });
    await notifyOrgPartners(submission.organisationId, {
      type: "SUBMISSION_RETURNED",
      title: "Annual Report returned for correction",
      message: reason,
      link: `/app/report/${submission.organisation.slug}`,
    });

    revalidatePath(`/app/report/${submission.organisation.slug}`);
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't return the submission." };
  }
}

/** PRD §9 — real document upload (Vercel Blob; Oracle DMS explicitly out of scope). Called from a field while the submission may not exist yet, so assertEditable's own lookup tolerates no row existing yet. */
export async function uploadAttachmentAction(
  orgId: string,
  periodId: string,
  sectionId: string,
  fieldId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  try {
    const { session, existing } = await assertEditable(orgId, periodId);

    // uploadDocument throws UploadValidationError (lib/blob.ts) for an oversized or
    // disallowed file type — the real message matters here more than most, since it's the
    // only feedback telling the grantee WHY their upload was rejected.
    const { url, sizeBytes, mimeType } = await uploadDocument(`org/${orgId}/${sectionId}`, file);

    const attachment = await prisma.attachment.create({
      data: {
        organisationId: orgId,
        submissionId: existing?.id,
        sectionId,
        fieldId,
        documentType: "Evidence",
        filename: file.name,
        blobUrl: url,
        mimeType,
        sizeBytes,
        uploadedById: session.user.id,
      },
    });

    await logAudit({ actorId: session.user.id, organisationId: orgId, action: "DOCUMENT_UPLOAD", entityType: "Attachment", entityId: attachment.id, after: { filename: file.name, sectionId, fieldId } });

    // Never return the raw private blob URL — it alone doesn't carry RBAC. Every real
    // download goes through this app-controlled route, which re-checks org access first.
    return { url: `/api/attachments/${attachment.id}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed — try again." };
  }
}
