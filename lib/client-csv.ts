"use client";

/** Client-side CSV generation for "export this chart's underlying data" (checklist: "Download
 *  filtered charts and underlying datasets") — the rows are already loaded on the page as
 *  props, so there's no reason to round-trip to a server endpoint just to re-serialize them. */
export function downloadCsv(filename: string, rows: Record<string, string | number>[], columns: { key: string; label: string }[]) {
  function cell(value: string | number): string {
    const raw = String(value ?? "");
    const s = typeof value === "string" && (/^\s*[=+@-]/.test(raw) || /^[\t\r\n]/.test(raw)) ? `'${raw}` : raw;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  const header = columns.map((c) => cell(c.label)).join(",");
  const lines = rows.map((row) => columns.map((c) => cell(row[c.key])).join(","));
  const csv = [header, ...lines].join("\r\n");
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
