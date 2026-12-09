import { letterFor } from "./form-numbering";
import { tierForGrant } from "./data/tier";
import { flattenAnswer } from "./text-utils";
import { extractTableForQuestion, tableToReadableText } from "./submission-tables";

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
    sections: {
      code: string;
      title: string;
      questions: { fieldKey: string; label: string; type: string; columns?: unknown; numberOverride: string | null; consumesLetterSlot?: boolean | null }[];
    }[];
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
      const value = sectionAnswers[q.fieldKey];
      const table = extractTableForQuestion(q, value, origin);
      row[`a${section.code}.${q.fieldKey}`] = table ? tableToReadableText(table) : flattenAnswer(value, origin);
    }
  }
  return row;
}

/**
 * One real spreadsheet per table-bearing question (Section 4's "Output Indicators", Section
 * 12's "Risk & Mitigation", etc.), one genuine row per table entry — not one giant cell. Used
 * to add extra sheets to the XLSX export; CSV has no multi-sheet equivalent, so it keeps the
 * readable-text fallback from submissionToWideRow() above instead.
 */
export function buildExtraTableSheets(
  submissions: ExportSubmission[],
  origin: string
): { name: string; columns: { key: string; label: string }[]; rows: Record<string, string>[] }[] {
  const sheets = new Map<string, { name: string; columns: { key: string; label: string }[]; rows: Record<string, string>[] }>();

  for (const submission of submissions) {
    const answers = record(submission.answers);
    for (const section of submission.schemaVersion.sections) {
      const sectionAnswers = record(answers[`a${section.code}`]);
      for (const q of section.questions) {
        const table = extractTableForQuestion(q, sectionAnswers[q.fieldKey], origin);
        if (!table) continue;

        const sheetKey = `${section.code}.${q.fieldKey}`;
        if (!sheets.has(sheetKey)) {
          sheets.set(sheetKey, {
            name: `${section.code}. ${q.label}`,
            columns: [
              { key: "organisation", label: "Organisation" },
              { key: "period", label: "Reporting Period" },
              { key: "submissionId", label: "Submission ID" },
              ...table.columns,
            ],
            rows: [],
          });
        }
        const sheet = sheets.get(sheetKey)!;
        for (const row of table.rows) {
          sheet.rows.push({
            organisation: submission.organisation.name,
            period: submission.reportingPeriod.label,
            submissionId: submission.id,
            ...row,
          });
        }
      }
    }
  }

  return [...sheets.values()];
}
