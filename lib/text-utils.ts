/**
 * Shared by every export format (PDF, wide CSV/XLSX, table-extraction) that turns a stored
 * `Submission.answers` value into plain text — pulled out so `stripHtml`/`flattenAnswer`
 * exist in exactly one place instead of being copy-pasted per format (they used to be
 * identically duplicated in lib/submission-pdf.tsx and lib/submission-export.ts).
 */

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function stripHtml(value: string): string {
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
 *  arrays) into one readable string. Rows join with " | ", a row's own fields join with "; " —
 *  accurate and complete, but NOT a table — see lib/submission-tables.ts for the real table
 *  extraction used for "repeatable"/sustainabilityProjects/riskProjects/scalingRecords/
 *  convergenceRecords questions. This stays the fallback for genuinely scalar/simple fields. */
export function flattenAnswer(value: unknown, origin: string): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") {
    const text = stripHtml(value);
    return text.startsWith("/api/attachments/") ? `${origin}${text}` : text;
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((v) => flattenAnswer(v, origin)).filter(Boolean).join(" | ");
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
