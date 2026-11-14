"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { requireSessionOrThrow } from "@/lib/authz/session";
import { assertRole } from "@/lib/authz/scope";
import { logAudit } from "@/lib/audit";
import { getSchemaVersionById } from "@/lib/data/forms";

/**
 * /investigate finding — every exported action below used to let its own `throw new Error(...)`
 * (or the auth guards') reach the caller uncaught, which every call site relied on via a bare
 * `<form action={fn}>` + error.tsx. Next.js redacts a thrown Server Action error's real message
 * in PRODUCTION BUILDS ONLY — the exact "Minified React error #441" root cause already fixed in
 * app/app/admin/actions.ts, reproduced here. Fixed the same way: every action returns
 * {error?: string} instead of throwing; callers (app/app/admin/forms/page.tsx, via
 * form-action-button.tsx) read that directly.
 */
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
  tierGate: Prisma.InputJsonValue | undefined;
  numberOverride: string | null;
  consumesLetterSlot: boolean;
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
      tierGate: (q.tierGate as Prisma.InputJsonValue | null) ?? undefined,
      numberOverride: q.numberOverride,
      consumesLetterSlot: q.consumesLetterSlot,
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

/**
 * /investigate finding — this used to be 15+ sequential, non-transactional writes (one
 * FormSchemaVersion, one FormSectionDef create + one FormQuestionDef createMany PER
 * section). getActiveSchemaVersion() picks whichever PUBLISHED row has the latest
 * publishedAt — which is always the brand-new row, set at the very first write here, before
 * any section/question exists yet. So a failure partway through this loop (a dropped
 * connection — this session hit exactly that against Neon, twice, earlier today) left a
 * half-built schema version sitting there AS the active one, silently breaking the Annual
 * Report form for every organisation on the platform — missing sections, missing questions
 * — until someone noticed and fixed the DB by hand. Now one atomic transaction: either the
 * whole new version (fully built) replaces the old one, or nothing changes at all.
 */
async function publishNewVersion(authoredById: string, versionIdToArchive: string, sections: EditableSection[]) {
  const renumbered = renumber(sections);

  return prisma.$transaction(
    async (tx) => {
      const current = await tx.formSchemaVersion.findUniqueOrThrow({ where: { id: versionIdToArchive } });
      const newVersionLabel = nextVersion(current.version);

      const newVersion = await tx.formSchemaVersion.create({
        data: { version: newVersionLabel, status: "PUBLISHED", publishedAt: new Date(), authoredById },
      });

      for (let i = 0; i < renumbered.length; i++) {
        const section = renumbered[i];
        const newSection = await tx.formSectionDef.create({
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
          await tx.formQuestionDef.createMany({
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
              tierGate: q.tierGate,
              numberOverride: q.numberOverride,
              consumesLetterSlot: q.consumesLetterSlot,
            })),
          });
        }
      }

      await tx.formSchemaVersion.update({ where: { id: current.id }, data: { status: "ARCHIVED" } });
      return newVersion;
    },
    // Default interactive-transaction timeout (5s) is tight for a form with many sections —
    // each section + its questions is its own round trip over Neon's serverless driver, and
    // a cold-start compute (observed live, twice, earlier today) adds real latency on top.
    { timeout: 20000 }
  ).then((newVersion) => {
    revalidatePath("/app/admin/forms");
    return newVersion;
  });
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

/** Textarea -> string[]: one entry per non-blank line. */
function linesToList(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

/** "Term: definition" per line -> [{term, definition}]. Lines without a colon are dropped. */
function linesToDefinitions(raw: FormDataEntryValue | null): { term: string; definition: string }[] {
  return linesToList(raw)
    .map((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return null;
      const term = line.slice(0, idx).trim();
      const definition = line.slice(idx + 1).trim();
      return term && definition ? { term, definition } : null;
    })
    .filter((d): d is { term: string; definition: string } => d !== null);
}

/** Comma-separated input -> string[] | undefined (for dropdown/radio/multiselect options). */
function commaToOptions(raw: FormDataEntryValue | null): string[] | undefined {
  const items = String(raw ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

export async function publishEditedSchemaAction(currentVersionId: string, formData: FormData): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    assertRole(session.user, ["SUPER_ADMIN"]);

    const current = await getSchemaVersionById(currentVersionId);
    if (!current) throw new Error("Schema version not found.");
    const sections = await loadEditableSections(currentVersionId);

    const edited = sections.map((section, i) => {
      const dbSection = current.sections[i];
      const hasGuidanceFields = formData.has(`whatToInclude__${dbSection.id}`);
      return {
        ...section,
        title: String(formData.get(`sectionTitle__${dbSection.id}`) ?? section.title),
        whatToInclude: hasGuidanceFields ? linesToList(formData.get(`whatToInclude__${dbSection.id}`)) : section.whatToInclude,
        whatNotToInclude: hasGuidanceFields ? linesToList(formData.get(`whatNotToInclude__${dbSection.id}`)) : section.whatNotToInclude,
        requiredEvidence: hasGuidanceFields ? linesToList(formData.get(`requiredEvidence__${dbSection.id}`)) : section.requiredEvidence,
        definitions: hasGuidanceFields ? linesToDefinitions(formData.get(`definitions__${dbSection.id}`)) : section.definitions,
        questions: section.questions.map((q, qi) => {
          const dbQ = dbSection.questions[qi];
          const isChoiceType = ["dropdown", "multiselect", "radio"].includes(q.type);
          return {
            ...q,
            label: String(formData.get(`label__${dbQ.id}`) ?? q.label),
            helpText: String(formData.get(`helpText__${dbQ.id}`) ?? q.helpText ?? "") || null,
            wordLimit: formData.get(`wordLimit__${dbQ.id}`) ? Number(formData.get(`wordLimit__${dbQ.id}`)) : q.wordLimit,
            required: formData.get(`required__${dbQ.id}`) === "on",
            mcaMandatory: formData.get(`mcaMandatory__${dbQ.id}`) === "on",
            options: isChoiceType && formData.has(`options__${dbQ.id}`) ? commaToOptions(formData.get(`options__${dbQ.id}`)) : q.options,
          };
        }),
      };
    });

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, edited);

    await logAudit({
      actorId: session.user.id,
      action: "FORM_PUBLISH",
      entityType: "FormSchemaVersion",
      entityId: newVersion.id,
      before: { version: current.version },
      after: { version: newVersion.version },
    });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't publish the schema." };
  }
}

// ---------------------------------------------------------------------------
// Structural actions — sections
// ---------------------------------------------------------------------------

export async function addSectionAction(currentVersionId: string, formData: FormData): Promise<{ error?: string }> {
  try {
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
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't add the section." };
  }
}

export async function removeSectionAction(currentVersionId: string, sectionCode: string): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    assertRole(session.user, ["SUPER_ADMIN"]);

    const sections = await loadEditableSections(currentVersionId);
    const removed = sections.find((s) => s.code === sectionCode);
    const remaining = sections.filter((s) => s.code !== sectionCode);
    if (remaining.length === sections.length) throw new Error("Section not found.");

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, remaining);
    await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, before: { removedSection: removed?.title } });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't remove the section." };
  }
}

export async function moveSectionAction(currentVersionId: string, sectionCode: string, direction: "up" | "down"): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    assertRole(session.user, ["SUPER_ADMIN"]);

    const sections = await loadEditableSections(currentVersionId);
    const index = sections.findIndex((s) => s.code === sectionCode);
    if (index === -1) throw new Error("Section not found.");
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= sections.length) return {}; // already at the edge — no-op

    [sections[index], sections[target]] = [sections[target], sections[index]];

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
    await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { movedSection: sections[target].title, direction } });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't move the section." };
  }
}

// ---------------------------------------------------------------------------
// Structural actions — questions within a section
// ---------------------------------------------------------------------------

const QUESTION_TYPES = ["text", "number", "currency", "date", "dropdown", "multiselect", "radio", "checkbox", "longtext", "file"] as const;

export async function addQuestionAction(currentVersionId: string, sectionCode: string, formData: FormData): Promise<{ error?: string }> {
  try {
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
      tierGate: undefined,
      numberOverride: null,
      consumesLetterSlot: true,
    });

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
    await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { addedQuestion: label, sectionCode } });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't add the question." };
  }
}

export async function removeQuestionAction(currentVersionId: string, sectionCode: string, fieldKey: string): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    assertRole(session.user, ["SUPER_ADMIN"]);

    const sections = await loadEditableSections(currentVersionId);
    const section = sections.find((s) => s.code === sectionCode);
    if (!section) throw new Error("Section not found.");
    const removed = section.questions.find((q) => q.fieldKey === fieldKey);
    section.questions = section.questions.filter((q) => q.fieldKey !== fieldKey);

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
    await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, before: { removedQuestion: removed?.label, sectionCode } });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't remove the question." };
  }
}

export async function moveQuestionAction(currentVersionId: string, sectionCode: string, fieldKey: string, direction: "up" | "down"): Promise<{ error?: string }> {
  try {
    const session = await requireSessionOrThrow();
    assertRole(session.user, ["SUPER_ADMIN"]);

    const sections = await loadEditableSections(currentVersionId);
    const section = sections.find((s) => s.code === sectionCode);
    if (!section) throw new Error("Section not found.");

    const index = section.questions.findIndex((q) => q.fieldKey === fieldKey);
    if (index === -1) throw new Error("Question not found.");
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= section.questions.length) return {};

    [section.questions[index], section.questions[target]] = [section.questions[target], section.questions[index]];

    const newVersion = await publishNewVersion(session.user.id, currentVersionId, sections);
    await logAudit({ actorId: session.user.id, action: "FORM_PUBLISH", entityType: "FormSchemaVersion", entityId: newVersion.id, after: { movedQuestion: fieldKey, sectionCode, direction } });
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't move the question." };
  }
}
