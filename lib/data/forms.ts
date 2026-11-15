import { prisma } from "@/lib/db/client";
import type { FormSection, FormGuidanceEntry, FormFieldType, FormFieldColumn } from "@/types/form";

/**
 * FormSectionDef stores a numeric `code` ("1".."16"); Submission.answers is
 * keyed by the legacy "a1".."a16" section id (inherited from
 * data/form-sections.ts, which the live dashboard transform also reads).
 * Every section in this schema follows "a" + code, so this one-line
 * derivation is the single place that convention is encoded — never
 * re-derive it inline elsewhere.
 */
export function sectionKeyFromCode(code: string): string {
  return `a${code}`;
}

export async function getActiveSchemaVersion() {
  return prisma.formSchemaVersion.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    include: { sections: { include: { questions: { orderBy: { order: "asc" } } }, orderBy: { order: "asc" } } },
  });
}

export async function getSchemaVersionById(id: string) {
  return prisma.formSchemaVersion.findUnique({
    where: { id },
    include: { sections: { include: { questions: { orderBy: { order: "asc" } } }, orderBy: { order: "asc" } } },
  });
}

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Of a schema version's mcaMandatory fields, how many are filled in this submission's answers?
 *
 * /review finding (deep-dive pass) — unlike its sibling sectionCompletionSummary just below,
 * this wasn't tier/conditional-aware: an MCA-mandatory field that's also tier-gated or
 * conditionally hidden would count as "missing" for a grantee who never had the chance to see
 * it at all. Confirmed via prisma/seed.ts that no live field today actually combines
 * mcaMandatory with tierGate/conditionalOn, so this had zero real-world effect yet — fixed
 * anyway, to the same visibility rule sectionCompletionSummary already uses, so a future Form
 * Builder edit can't silently reintroduce this gap.
 */
export function mcaCompletion(
  schema: { sections: { code: string; questions: { fieldKey: string; mcaMandatory: boolean; conditionalOn: unknown; tierGate: unknown }[] }[] },
  answers: Record<string, Record<string, unknown>>,
  tier: "A" | "B" | "C"
): { total: number; filled: number; pct: number } {
  const mandatory = schema.sections.flatMap((s) => {
    const sectionKey = sectionKeyFromCode(s.code);
    const sectionAnswers = answers[sectionKey] ?? {};
    return s.questions
      .filter((q) => {
        if (!q.mcaMandatory) return false;
        const cond = q.conditionalOn as { fieldId: string; equals: string } | null;
        if (cond && sectionAnswers[cond.fieldId] !== cond.equals) return false;
        const gate = q.tierGate as ("A" | "B" | "C")[] | null;
        if (gate && !gate.includes(tier)) return false;
        return true;
      })
      .map((q) => ({ sectionKey, fieldKey: q.fieldKey }));
  });
  if (mandatory.length === 0) return { total: 0, filled: 0, pct: 100 };
  const filled = mandatory.filter((f) => !isEmpty(answers[f.sectionKey]?.[f.fieldKey])).length;
  return { total: mandatory.length, filled, pct: Math.round((filled / mandatory.length) * 100) };
}

/**
 * Section-wise completion, mirroring real-annual-report-form.tsx's own client-side
 * computeStatus()/isRequiredAndVisible() logic server-side (for the Analytics Summary CSV —
 * "organisation-wise completion status, section-wise progress"), tier- and conditional-aware
 * so a hidden required field never counts as missing.
 */
export function sectionCompletionSummary(
  schema: { sections: { code: string; questions: { fieldKey: string; required: boolean; conditionalOn: unknown; tierGate: unknown }[] }[] },
  answers: Record<string, Record<string, unknown>>,
  tier: "A" | "B" | "C"
): { totalSections: number; completedSections: number; pct: number } {
  let completedSections = 0;
  for (const section of schema.sections) {
    const sectionAnswers = answers[sectionKeyFromCode(section.code)] ?? {};
    const visibleRequired = section.questions.filter((q) => {
      if (!q.required) return false;
      const cond = q.conditionalOn as { fieldId: string; equals: string } | null;
      if (cond && sectionAnswers[cond.fieldId] !== cond.equals) return false;
      const gate = q.tierGate as ("A" | "B" | "C")[] | null;
      if (gate && !gate.includes(tier)) return false;
      return true;
    });
    if (visibleRequired.length === 0) {
      if (section.questions.some((q) => !isEmpty(sectionAnswers[q.fieldKey]))) completedSections++;
    } else if (visibleRequired.every((q) => !isEmpty(sectionAnswers[q.fieldKey]))) {
      completedSections++;
    }
  }
  const totalSections = schema.sections.length;
  return { totalSections, completedSections, pct: totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0 };
}

type SchemaVersionWithContent = NonNullable<Awaited<ReturnType<typeof getActiveSchemaVersion>>>;

/** DB-backed schema version -> the exact FormSection[]/FormGuidanceEntry[] shape the existing form UI components already consume. */
export function toFormSections(schema: SchemaVersionWithContent): FormSection[] {
  return schema.sections.map((s) => ({
    id: sectionKeyFromCode(s.code),
    order: s.order,
    code: s.code,
    title: s.title,
    description: s.description ?? undefined,
    legalBasis: s.legalBasis ?? undefined,
    core: s.core,
    mcaMandatory: s.mcaMandatory,
    fields: s.questions.map((q) => ({
      id: q.fieldKey,
      label: q.label,
      helpText: q.helpText ?? undefined,
      required: q.required,
      mcaMandatory: q.mcaMandatory,
      type: q.type as FormFieldType,
      options: (q.options as string[] | null) ?? undefined,
      wordLimit: q.wordLimit ?? undefined,
      columns: (q.columns as unknown as FormFieldColumn[] | null) ?? undefined,
      conditionalOn: (q.conditionalOn as { fieldId: string; equals: string } | null) ?? undefined,
      tierGate: (q.tierGate as ("A" | "B" | "C")[] | null) ?? undefined,
      numberOverride: q.numberOverride ?? undefined,
      consumesLetterSlot: q.consumesLetterSlot,
    })),
  }));
}

export function toFormGuidance(schema: SchemaVersionWithContent): FormGuidanceEntry[] {
  return schema.sections
    .filter((s) => s.whatToInclude.length > 0 || s.whatNotToInclude.length > 0 || s.requiredEvidence.length > 0 || s.definitions)
    .map((s) => ({
      sectionId: sectionKeyFromCode(s.code),
      whatToInclude: s.whatToInclude.length > 0 ? s.whatToInclude : undefined,
      whatNotToInclude: s.whatNotToInclude.length > 0 ? s.whatNotToInclude : undefined,
      requiredEvidence: s.requiredEvidence.length > 0 ? s.requiredEvidence : undefined,
      definitions: (s.definitions as { term: string; definition: string }[] | null) ?? undefined,
    }));
}
