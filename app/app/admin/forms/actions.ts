"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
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

// ---------------------------------------------------------------------------
// The editable, in-memory shape every structural action works against.
// Loaded from the current version, mutated in plain JS, then written out as
// a brand-new FormSchemaVersion — the same "never mutate the published
// version in place" rule the text-edit flow already followed, now shared by
// every kind of edit (text, add/remove/reorder section, add/remove/reorder
// question).
// ---------------------------------------------------------------------------

interface EditableQuestion {
  fieldKey: string;
  label: string;
  helpText: string | null;
  type: string;
  options: Prisma.InputJsonValue | undefined;
  wordLimit: number | null;
  required: boolean;
  mcaMandatory: boolean;
  conditionalOn: Prisma.InputJsonValue | undefined;
  columns: Prisma.InputJsonValue | undefined;
}

interface EditableSection {
  code: string;
  title: string;
  description: string | null;
  legalBasis: string | null;
  core: boolean;
  mcaMandatory: boolean;
  whatToInclude: string[];
  whatNotToInclude: string[];
  definitions: Prisma.InputJsonValue | undefined;
  requiredEvidence: string[];
  questions: EditableQuestion[];
}

type SchemaVersionWithContent = NonNullable<Awaited<ReturnType<typeof getSchemaVersionById>>>;

function toEditableSections(current: SchemaVersionWithContent): EditableSection[] {
  return current.sections.map((s) => ({
    code: s.code,
    title: s.title,
    description: s.description,
    legalBasis: s.legalBasis,
    core: s.core,
    mcaMandatory: s.mcaMandatory,
    whatToInclude: s.whatToInclude,
    whatNotToInclude: s.whatNotToInclude,
    definitions: (s.definitions as Prisma.InputJsonValue | null) ?? undefined,
    requiredEvidence: s.requiredEvidence,
    questions: s.questions.map((q) => ({
      fieldKey: q.fieldKey,
      label: q.label,
      helpText: q.helpText,
      type: q.type,
      options: (q.options as Prisma.InputJsonValue | null) ?? undefined,
      wordLimit: q.wordLimit,
      required: q.required,
      mcaMandatory: q.mcaMandatory,
      conditionalOn: (q.conditionalOn as Prisma.InputJsonValue | null) ?? undefined,
      columns: (q.columns as Prisma.InputJsonValue | null) ?? undefined,
    })),
  }));
}

/**
 * Renumbers section `code`s 1..N (and question order 0..N-1 within each
 * section) to match the array's current order, so "Section N" always
 * reads as true sequential position after an add/remove/reorder. This is
 * safe across versions: a section's code is only ever read back together
 * with the rest of its own version (lib/data/forms.ts's
 * sectionKeyFromCode), never compared across versions, so renumbering
 * never misaligns an existing Submission — those stay pinned to their own
 * already-published version, untouched by this function.
 */
function renumber(sections: EditableSection[]): EditableSection[] {
  return sections.map((s, i) => ({ ...s, code: String(i + 1) }));
}

async function publishNewVersion(authoredById: string, versionIdToArchive: string, sections: EditableSection[]) {
  const current = await prisma.formSchemaVersion.findUniqueOrThrow({ where: { id: versionIdToArchive } });
  const newVersionLabel = nextVersion(current.version);

  const newVersion = await prisma.formSchemaVersion.create({
    data: { version: newVersionLabel, status: "PUBLISHED", publishedAt: new Date(), authoredById },
  });

  const renumbered = renumber(sections);
  for (let i = 0; i < renumbered.length; i++) {
    const section = renumbered[i];
    const newSection = await prisma.formSectionDef.create({
      data: {
        schemaVersionId: newVersion.id,
        order: i,
        code: section.code,
        title: section.title,
        description: section.description,
        legalBasis: section.legalBasis,
        core: section.core,
        mcaMandatory: section.mcaMandatory,
        whatToInclude: section.whatToInclude,
        whatNotToInclude: section.whatNotToInclude,
        definitions: section.definitions,
        requiredEvidence: section.requiredEvidence,
      },
    });

    if (section.questions.length > 0) {
      await prisma.formQuestionDef.createMany({
        data: section.questions.map((q, qi) => ({
          sectionId: newSection.id,
          order: qi,
          fieldKey: q.fieldKey,
          label: q.label,
          helpText: q.helpText,
          type: q.type,
          options: q.options,
          wordLimit: q.wordLimit,
          required: q.required,
          mcaMandatory: q.mcaMandatory,
          conditionalOn: q.conditionalOn,
          columns: q.columns,
        })),
      });
    }
  }

  await prisma.formSchemaVersion.update({ where: { id: current.id }, data: { status: "ARCHIVED" } });

  revalidatePath("/app/admin/forms");
  return newVersion;
}

async function loadEditableSections(schemaVersionId: string): Promise<EditableSection[]> {
  const current = await getSchemaVersionById(schemaVersionId);
  if (!current) throw new Error("Schema version not found.");
  return toEditableSections(current);
}

function slugify(label: string, existing: Set<string>): string {
  const base = label
    .trim()
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(/\s+/)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join("") || "field";
  let key = base;
  let n = 2;
  while (existing.has(key)) key = `${base}${n++}`;
  return key;
}

// ---------------------------------------------------------------------------
// Text-edit flow (unchanged behavior, now funneled through publishNewVersion)
// ---------------------------------------------------------------------------

export async function publishEditedSchemaAction(currentVersionId: string, formData: FormData) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const current = await getSchemaVersionById(currentVersionId);
  if (!current) throw new Error("Schema version not found.");
  const sections = await loadEditableSections(currentVersionId);

  const edited = sections.map((section, i) => ({
    ...section,
    title: String(formData.get(`sectionTitle__${current.sections[i].id}`) ?? section.title),
    questions: section.questions.map((q, qi) => {
      const dbQ = current.sections[i].questions[qi];
      return {
        ...q,
        label: String(formData.get(`label__${dbQ.id}`) ?? q.label),
        helpText: String(formData.get(`helpText__${dbQ.id}`) ?? q.helpText ?? "") || null,
        wordLimit: formData.get(`wordLimit__${dbQ.id}`) ? Number(formData.get(`wordLimit__${dbQ.id}`)) : q.wordLimit,
        required: formData.get(`required__${dbQ.id}`) === "on",
        mcaMandatory: formData.get(`mcaMandatory__${dbQ.id}`) === "on",
      };
    }),
  }));

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, edited);

  await logAudit({
    actorId: session.user.id,
    action: "FORM_PUBLISH",
    entityType: "FormSchemaVersion",
    entityId: newVersion.id,
    before: { version: current.version },
    after: { version: newVersion.version },
  });
}

// ---------------------------------------------------------------------------
// Structural actions — sections
// ---------------------------------------------------------------------------

export async function addSectionAction(currentVersionId: string, formData: FormData) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Section title is required.");

  const sections = await loadEditableSections(currentVersionId);
  sections.push({
    code: String(sections.length + 1), // renumbered anyway in publishNewVersion
    title,
    description: null,
    legalBasis: null,
    core: false,
    mcaMandatory: false,
    whatToInclude: [],
    whatNotToInclude: [],
    definitions: undefined,
    requiredEvidence: [],
    questions: [],
  });

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { addedSection: title } });
}

export async function removeSectionAction(currentVersionId: string, sectionCode: string) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const sections = await loadEditableSections(currentVersionId);
  const removed = sections.find((s) => s.code === sectionCode);
  const remaining = sections.filter((s) => s.code !== sectionCode);
  if (remaining.length === sections.length) throw new Error("Section not found.");

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, remaining);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, before: { removedSection: removed?.title } });
}

export async function moveSectionAction(currentVersionId: string, sectionCode: string, direction: "up" | "down") {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const sections = await loadEditableSections(currentVersionId);
  const index = sections.findIndex((s) => s.code === sectionCode);
  if (index === -1) throw new Error("Section not found.");
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= sections.length) return; // already at the edge — no-op

  [sections[index], sections[target]] = [sections[target], sections[index]];

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { movedSection: sections[target].title, direction } });
}

// ---------------------------------------------------------------------------
// Structural actions — questions within a section
// ---------------------------------------------------------------------------

const QUESTION_TYPES = ["text", "number", "currency", "date", "dropdown", "multiselect", "radio", "checkbox", "longtext", "file"] as const;

export async function addQuestionAction(currentVersionId: string, sectionCode: string, formData: FormData) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const label = String(formData.get("label") ?? "").trim();
  const type = String(formData.get("type") ?? "text");
  if (!label) throw new Error("Question label is required.");
  if (!(QUESTION_TYPES as readonly string[]).includes(type)) throw new Error("Invalid question type.");
  const optionsRaw = String(formData.get("options") ?? "").trim();
  const options = optionsRaw ? optionsRaw.split(",").map((o) => o.trim()).filter(Boolean) : undefined;

  const sections = await loadEditableSections(currentVersionId);
  const section = sections.find((s) => s.code === sectionCode);
  if (!section) throw new Error("Section not found.");

  const existingKeys = new Set(sections.flatMap((s) => s.questions.map((q) => q.fieldKey)));
  section.questions.push({
    fieldKey: slugify(label, existingKeys),
    label,
    helpText: null,
    type,
    options,
    wordLimit: type === "longtext" ? 200 : null,
    required: false,
    mcaMandatory: false,
    conditionalOn: undefined,
    columns: undefined,
  });

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { addedQuestion: label, sectionCode } });
}

export async function removeQuestionAction(currentVersionId: string, sectionCode: string, fieldKey: string) {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const sections = await loadEditableSections(currentVersionId);
  const section = sections.find((s) => s.code === sectionCode);
  if (!section) throw new Error("Section not found.");
  const removed = section.questions.find((q) => q.fieldKey === fieldKey);
  section.questions = section.questions.filter((q) => q.fieldKey !== fieldKey);

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, before: { removedQuestion: removed?.label, sectionCode } });
}

export async function moveQuestionAction(currentVersionId: string, sectionCode: string, fieldKey: string, direction: "up" | "down") {
  const session = await requireSessionOrThrow();
  assertRole(session.user, ["SUPER_ADMIN"]);

  const sections = await loadEditableSections(currentVersionId);
  const section = sections.find((s) => s.code === sectionCode);
  if (!section) throw new Error("Section not found.");

  const index = section.questions.findIndex((q) => q.fieldKey === fieldKey);
  if (index === -1) throw new Error("Question not found.");
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= section.questions.length) return;

  [section.questions[index], section.questions[target]] = [section.questions[target], section.questions[index]];

  const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
  await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { movedQuestion: fieldKey, sectionCode, direction } });
}
