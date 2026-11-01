import { letterFor } from "./form-numbering";
import { tierForGrant } from "./data/tier";

/**
 * Checklist "CSV export structure" fix — one row per organisation/submission, one column
 * per question, headers carry the SAME question numbers ("1a", "2d", ...) shown in the live
 * form, section-wise. Replaces the old one-row-per-answer-leaf export, which repeated every
 * submission's metadata on every single row and was flagged as "overlapping/duplicated,
 * difficult to interpret."
 *
 * Column headers are built from each question's STATIC position in the schema (ignoring any
 * one submission's conditional/tier-hidden fields) — that's what makes the column layout
 * identical across every organisation on the same schema version, so the same column always
 * means the same question for everyone, with blank cells for a field that didn't apply to a
 * given org rather than a shifted/misaligned column.
 */
type ExportSubmission = {
  id: string;
  status: string;
  submittedAt: Date | null;
  updatedAt: Date;
  organisation: { name: string; slug: string };
  reportingPeriod: { label: string };
  submittedBy: { name: string } | null;
  schemaVersion: {
    version: string;
    sections: { code: string; title: string; questions: { fieldKey: string; label: string; numberOverride: string | null; consumesLetterSlot?: boolean | null }[] }[];
  };
  answers: unknown;
};

const FIXED_COLUMNS = [
  { key: "organisation", label: "Organisation" },
  { key: "orgSlug", label: "Organisation Slug" },
  { key: "submissionId", label: "Submission ID" },
  { key: "period", label: "Reporting Period" },
  { key: "status", label: "Status" },
  { key: "tier", label: "Grantee Tier" },
  { key: "schemaVersion", label: "Form Version" },
  { key: "submittedBy", label: "Submitted By" },
  { key: "submittedAt", label: "Submitted At (UTC)" },
  { key: "updatedAt", label: "Last Updated (UTC)" },
];

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?\s*>|<\/p>|<\/div>|<\/li>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .trim();
}

/** Turns an arbitrarily-nested answer value (scalar, repeatable rows, nested project/mechanism
 *  arrays) into one readable string for a single CSV cell. Rows join with " | ", a row's own
 *  fields join with "; " — accurate and complete, if not maximally pretty for very deep nesting. */
function flattenAnswer(value: unknown, origin: string): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    const text = stripHtml(value);
    // File-type answers on the real app are stored as a relative /api/attachments/<id> path —
    // make it a clickable absolute URL so it's directly usable from an emailed/downloaded CSV.
    return text.startsWith("/api/attachments/") ? `${origin}${text}` : text;
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((v) => flattenAnswer(v, origin))
      .filter(Boolean)
      .join(" | ");
  }
  if (typeof value === "object") {
    return Object.entries(record(value))
      .map(([k, v]) => {
        const s = flattenAnswer(v, origin);
        return s ? `${k}: ${s}` : null;
      })
      .filter(Boolean)
      .join("; ");
  }
  return String(value);
}

/** The full column list for a given schema version — stable across every submission on it. */
export function wideColumnsForSchema(schema: ExportSubmission["schemaVersion"]): { key: string; label: string }[] {
  const columns = [...FIXED_COLUMNS];
  for (const section of schema.sections) {
    let letterIndex = 0;
    for (const q of section.questions) {
      const consumesSlot = !q.numberOverride || q.consumesLetterSlot !== false;
      const number = q.numberOverride ?? `${section.code}${letterFor(letterIndex)}`;
      if (consumesSlot) letterIndex++;
      columns.push({ key: `a${section.code}.${q.fieldKey}`, label: `${number}. ${q.label}` });
    }
  }
  return columns;
}

/** One flat row for this submission, keyed exactly the same way wideColumnsForSchema() labels them. */
export function submissionToWideRow(submission: ExportSubmission, origin: string): Record<string, string> {
  const answers = record(submission.answers);
  const a1 = record(answers.a1);
  const grantReceived = parseFloat(String(a1.cumulativeGrantReceived ?? ""));
  const tier = Number.isFinite(grantReceived) ? tierForGrant(grantReceived) : "A";

  const row: Record<string, string> = {
    organisation: submission.organisation.name,
    orgSlug: submission.organisation.slug,
    submissionId: submission.id,
    period: submission.reportingPeriod.label,
    status: submission.status,
    tier,
    schemaVersion: submission.schemaVersion.version,
    submittedBy: submission.submittedBy?.name ?? "",
    submittedAt: submission.submittedAt?.toISOString() ?? "",
    updatedAt: submission.updatedAt.toISOString(),
  };

  for (const section of submission.schemaVersion.sections) {
    const sectionAnswers = record(answers[`a${section.code}`]);
    for (const q of section.questions) {
      row[`a${section.code}.${q.fieldKey}`] = flattenAnswer(sectionAnswers[q.fieldKey], origin);
    }
  }
  return row;
}
