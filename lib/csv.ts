/** PRD §20 — real CSV export. Escapes per RFC 4180: wrap in quotes whenever a value contains a comma, quote, or newline; double any embedded quotes. */
export function toCsv(rows: Record<string, string | number>[], columns: { key: string; label: string }[]): string {
  function cell(value: string | number): string {
    const s = String(value ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  const header = columns.map((c) => cell(c.label)).join(",");
  const lines = rows.map((row) => columns.map((c) => cell(row[c.key])).join(","));
  return [header, ...lines].join("\r\n");
}

export function csvResponse(filename: string, csv: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
