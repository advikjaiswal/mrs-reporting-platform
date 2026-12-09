import { MECHANISM_DEFS, RISK_PROMPTS, RISK_CATEGORY_LABELS } from "./section12-config";
import { stripHtml } from "./text-utils";

/**
 * Client-reported bug (2026-12-09): "Downloaded submissions in PDF — not getting Section 4
 * Output table, Section 5 Outcome table, Section 6 Impact table, Section 12 Sustainability
 * and Risk tables, Section 14 SDG table. Nor is the complete data shown in a table format in
 * the Excel and CSV files."
 *
 * Root cause: every export (PDF via lib/submission-pdf.tsx, CSV/XLSX via
 * lib/submission-export.ts) ran every question's answer — including repeatable-table and
 * Section 12's bespoke nested fields — through the same generic `flattenAnswer`, which
 * collapses an array of row objects into one semicolon/pipe-joined string. Confirmed live
 * against a real submitted org (Shivganga Samagra Gram Vikas Parishad): the Section 4
 * "outputs" cell alone came out as one 6,000+ character unbroken blob with no column
 * headers and no row boundaries — in the PDF that renders as a wall of text with zero visual
 * resemblance to a table (hence "not getting the table at all"), and in a CSV/XLSX cell it's
 * one oversized, unreadable field.
 *
 * This module is the single place that knows how to turn each of those question types back
 * into real {columns, rows} — used by the PDF (to draw an actual grid), the CSV/XLSX wide
 * sheet (to produce a readable, labeled, one-line-per-row cell instead of blob soup), and the
 * XLSX's extra per-table sheets (to produce one genuine spreadsheet row per table row). One
 * extraction, three consumers — same reasoning as lib/password-reset.ts and
 * lib/submission-locking.ts: duplicated logic here would just drift again.
 */

export interface TableColumn {
  key: string;
  label: string;
}

export interface ExtractedTable {
  columns: TableColumn[];
  rows: Record<string, string>[];
}

function s(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return stripHtml(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(s).filter(Boolean).join(", ");
  return "";
}

function withOrigin(value: string, origin: string): string {
  return value.startsWith("/api/attachments/") ? `${origin}${value}` : value;
}

function flattenFields(fields: unknown): string {
  const rec = fields !== null && typeof fields === "object" && !Array.isArray(fields) ? (fields as Record<string, unknown>) : {};
  return Object.entries(rec)
    .map(([k, v]) => {
      const text = s(v);
      return text ? `${k}: ${text}` : null;
    })
    .filter(Boolean)
    .join("; ");
}

type RepeatableColumnDef = { id: string; label: string; type?: string };

/** Generic "repeatable" question (Sections 2, 4, 5, 6, 14, etc.) — one row per entry, using
 *  the question's own declared `columns` for header labels/order, not raw JSON key order. */
export function extractRepeatableRows(value: unknown, columns: unknown, origin: string): ExtractedTable | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const cols = Array.isArray(columns) ? (columns as RepeatableColumnDef[]).filter((c) => c && typeof c.id === "string") : [];
  if (cols.length === 0) return null;
  return {
    columns: cols.map((c) => ({ key: c.id, label: c.label })),
    rows: value.map((row) => {
      const rec = row !== null && typeof row === "object" && !Array.isArray(row) ? (row as Record<string, unknown>) : {};
      const out: Record<string, string> = {};
      for (const c of cols) {
        const text = s(rec[c.id]);
        out[c.id] = c.type === "evidence" ? withOrigin(text, origin) : text;
      }
      return out;
    }),
  };
}

/** Section 12 — "Sustainability Mechanisms". Each project carries a FIXED-length `mechanisms`
 *  array positionally indexed to MECHANISM_DEFS; only checked ones were actually filled in. */
export function extractSustainabilityTable(value: unknown): ExtractedTable | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows: Record<string, string>[] = [];
  for (const project of value) {
    const p = (project ?? {}) as { name?: unknown; mechanisms?: unknown; remark?: unknown };
    const mechanisms = Array.isArray(p.mechanisms) ? p.mechanisms : [];
    mechanisms.forEach((m, i) => {
      const entry = (m ?? {}) as { checked?: unknown; why?: unknown; remark?: unknown; fields?: unknown };
      if (!entry.checked) return;
      rows.push({
        project: s(p.name),
        mechanism: MECHANISM_DEFS[i]?.name ?? `Mechanism ${i + 1}`,
        why: s(entry.why),
        details: flattenFields(entry.fields),
        remark: s(entry.remark),
      });
    });
  }
  if (rows.length === 0) return null;
  return {
    columns: [
      { key: "project", label: "Project / Intervention" },
      { key: "mechanism", label: "Sustainability Mechanism" },
      { key: "why", label: "Why / Rationale" },
      { key: "details", label: "Details" },
      { key: "remark", label: "Remark" },
    ],
    rows,
  };
}

/** Section 12 — "Risk & Mitigation". Each project carries a FIXED-length `rows` array
 *  positionally indexed to RISK_PROMPTS/RISK_CATEGORY_LABELS; skip prompts left entirely blank. */
export function extractRiskTable(value: unknown): ExtractedTable | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows: Record<string, string>[] = [];
  for (const project of value) {
    const p = (project ?? {}) as { project?: unknown; rows?: unknown };
    const prows = Array.isArray(p.rows) ? p.rows : [];
    prows.forEach((row, i) => {
      const r = (row ?? {}) as { faced?: unknown; mitigation?: unknown; effect?: unknown; status?: unknown; remark?: unknown };
      const faced = s(r.faced);
      const mitigation = s(r.mitigation);
      const effect = s(r.effect);
      if (!faced && !mitigation && !effect) return;
      rows.push({
        project: s(p.project),
        category: RISK_CATEGORY_LABELS[i] ?? RISK_PROMPTS[i] ?? `Risk ${i + 1}`,
        faced,
        mitigation,
        effect,
        status: s(r.status),
        remark: s(r.remark),
      });
    });
  }
  if (rows.length === 0) return null;
  return {
    columns: [
      { key: "project", label: "Project / Intervention" },
      { key: "category", label: "Risk Category" },
      { key: "faced", label: "Risk Faced" },
      { key: "mitigation", label: "Mitigation Strategy" },
      { key: "effect", label: "Effect on Outcomes / Impact" },
      { key: "status", label: "Status" },
      { key: "remark", label: "Remark" },
    ],
    rows,
  };
}

const SCALING_COLUMNS: TableColumn[] = [
  { key: "project", label: "Project / Intervention" },
  { key: "potential", label: "Potential for Expansion/Replication" },
  { key: "geographies", label: "Geographies It Can Be Scaled To" },
  { key: "audienceSize", label: "Target Audience Size" },
  { key: "timing", label: "Planned/Potential Time of Scaling" },
  { key: "challenges", label: "Challenges Foreseen" },
  { key: "adaptation", label: "Changes Needed to Adapt" },
  { key: "remark", label: "Remark" },
];

/** Section 12 — "Scaling Records". Flat array of records, no nesting. */
export function extractScalingTable(value: unknown): ExtractedTable | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows = value.map((r) => {
    const rec = (r ?? {}) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const c of SCALING_COLUMNS) out[c.key] = s(rec[c.key]);
    return out;
  });
  return { columns: SCALING_COLUMNS, rows };
}

const CONVERGENCE_COLUMNS: TableColumn[] = [
  { key: "project", label: "Project / Intervention" },
  { key: "government", label: "Convergence with Government Schemes" },
  { key: "goals", label: "Alignment with National/International Goals" },
  { key: "evidenceUrl", label: "Evidence URL" },
  { key: "evidenceNote", label: "Evidence Note" },
  { key: "remark", label: "Remark" },
];

/** Section 12 — "Convergence Records". Flat array of records, no nesting. */
export function extractConvergenceTable(value: unknown): ExtractedTable | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rows = value.map((r) => {
    const rec = (r ?? {}) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const c of CONVERGENCE_COLUMNS) out[c.key] = s(rec[c.key]);
    return out;
  });
  return { columns: CONVERGENCE_COLUMNS, rows };
}

export type TableQuestion = { type: string; columns?: unknown };

/** The one dispatch point every consumer (PDF, CSV/XLSX wide row, XLSX extra sheets) calls —
 *  returns null for a question that isn't one of the table-bearing types, so the caller falls
 *  back to flattenAnswer exactly as before for every ordinary scalar/text/dropdown/file field. */
export function extractTableForQuestion(question: TableQuestion, value: unknown, origin: string): ExtractedTable | null {
  switch (question.type) {
    case "repeatable":
      return extractRepeatableRows(value, question.columns, origin);
    case "sustainabilityProjects":
      return extractSustainabilityTable(value);
    case "riskProjects":
      return extractRiskTable(value);
    case "scalingRecords":
      return extractScalingTable(value);
    case "convergenceRecords":
      return extractConvergenceTable(value);
    default:
      return null;
  }
}

/** For formats that can only ever have one cell per question (the wide CSV/XLSX sheet, and
 *  the PDF's plain-text fallback) — one clearly labeled line per row instead of the old
 *  unlabeled, unbroken semicolon/pipe blob. Still one cell, but now actually readable. */
export function tableToReadableText(table: ExtractedTable | null): string {
  if (!table || table.rows.length === 0) return "";
  return table.rows.map((row, i) => `Row ${i + 1}: ` + table.columns.map((c) => `${c.label}: ${row[c.key] || "—"}`).join(" | ")).join("\n");
}
