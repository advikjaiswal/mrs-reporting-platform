"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { assertRole } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { getSchemaVersionById } from "@/lib/data/forms";

function nextVersion(current: string): string {
  const parts = current.split(".").map(Number);
  parts[1] = (parts[1] ?? 0) + 1;
  return parts.join(".");
}

/**
 * PRD §6.1/§6.2 — edits never mutate the published version in place. Saving
 * creates a whole new FormSchemaVersion (sections + questions cloned with
 * the submitted edits applied), archives the one being edited, and
 * publishes the new one. Every existing Submission keeps its own
 * schemaVersionId, so it keeps rendering against the version it was filled
 * under — this function never touches Submission rows.
 */
export async function publishEditedSchemaAction(currentVersionId: string, formData: FormData) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const current = await getSchemaVersionById(currentVersionId);
  if (!current) throw new Error("Schema version not found.");

  const newVersionLabel = nextVersion(current.version);

  const newVersion = await prisma.formSchemaVersion.create({
    data: { version: newVersionLabel, status: "PUBLISHED", publishedAt: new Date(), authoredById: session.user.id },
  });

  for (const section of current.sections) {
    const newSection = await prisma.formSectionDef.create({
      data: {
        schemaVersionId: newVersion.id,
        order: section.order,
        code: section.code,
        title: String(formData.get(`sectionTitle__${section.id}`) ?? section.title),
        description: section.description,
        legalBasis: section.legalBasis,
        core: section.core,
        mcaMandatory: section.mcaMandatory,
        whatToInclude: section.whatToInclude,
        whatNotToInclude: section.whatNotToInclude,
        definitions: section.definitions ?? undefined,
        requiredEvidence: section.requiredEvidence,
      },
    });

    await prisma.formQuestionDef.createMany({
      data: section.questions.map((q) => ({
        sectionId: newSection.id,
        order: q.order,
        fieldKey: q.fieldKey,
        label: String(formData.get(`label__${q.id}`) ?? q.label),
        helpText: String(formData.get(`helpText__${q.id}`) ?? q.helpText ?? "") || null,
        type: q.type,
        options: q.options ?? undefined,
        wordLimit: formData.get(`wordLimit__${q.id}`) ? Number(formData.get(`wordLimit__${q.id}`)) : q.wordLimit,
        required: formData.get(`required__${q.id}`) === "on",
        mcaMandatory: formData.get(`mcaMandatory__${q.id}`) === "on",
        conditionalOn: q.conditionalOn ?? undefined,
        columns: q.columns ?? undefined,
      })),
    });
  }

  await prisma.formSchemaVersion.update({ where: { id: current.id }, data: { status: "ARCHIVED" } });

  await logAudit({
    actorId: session.user.id,
    action: "FORM_PUBLISH",
    entityType: "FormSchemaVersion",
    entityId: newVersion.id,
    before: { version: current.version },
    after: { version: newVersionLabel },
  });

  revalidatePath("/app/admin/forms");
}
