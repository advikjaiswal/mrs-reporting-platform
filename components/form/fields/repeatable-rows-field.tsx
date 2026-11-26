"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownField } from "./select-field";
import { CheckboxField } from "./checkbox-field";
import { EvidenceCell } from "./evidence-cell";
import type { FormFieldColumn } from "@/types";

type RowData = Record<string, string>;

interface RepeatableRowsFieldProps {
  columns: FormFieldColumn[];
  rows: RowData[];
  onChange: (rows: RowData[]) => void;
  id: string;
  label: string;
  /** Per-row, per-column evidence uploads (checklist "where to access links" fix) — keyed by
   *  row index + column id so each cell's Attachment is distinguishable in the Documents list. */
  onFileUpload?: (rowIndex: number, colId: string, file: File) => Promise<{ url?: string; error?: string }>;
}

/**
 * /review finding (deep-dive pass) — real, reproducible bug: EvidenceCell's own `onChange`
 * only fires asynchronously, after its upload's network round-trip resolves. It used to be
 * wired as `(v) => updateCell(i, c.id, v)`, where `updateCell` closed over THIS render's
 * `rows` array and plain positional index `i` at the moment the upload started. If the user
 * removed an EARLIER row in the same table before that upload finished, two different rows'
 * positions shift — so by the time the upload resolved and called that stale closure, it
 * either wrote the new evidence URL into the WRONG row, or (worse) overwrote the current
 * (now-shorter) `rows` array with the stale 3-row snapshot it still held — silently
 * resurrecting the row the user had just deleted. Not a race that needs adversarial timing:
 * any evidence upload that takes a moment (which is the normal case) racing an unrelated
 * "remove row" click anywhere earlier in the same table reproduces it.
 *
 * Fixed with stable per-row ids (assigned once per row, independent of its current array
 * position) used for both the React `key` — so an in-flight EvidenceCell's own local
 * `uploading`/`error` state survives an unrelated row's removal instead of being silently
 * unmounted — and for resolving a pending update to whatever position that row holds at
 * COMPLETION time, via always-current refs (not the render-time closure) for `rows`/`rowIds`/
 * `onChange`. A row removed out from under a still-in-flight update is correctly a no-op
 * (nothing left to write into) instead of corrupting a different row.
 */
function RowsTable({
  columns,
  rows,
  rowIds,
  onChange,
  onAddRow,
  onRemoveRow,
  id,
  onFileUpload,
}: Omit<RepeatableRowsFieldProps, "label" | "onChange"> & {
  rowIds: string[];
  onChange: (rows: RowData[]) => void;
  onAddRow: () => void;
  onRemoveRow: (rowIndex: number) => void;
}) {
  const rowsRef = useRef(rows);
  const rowIdsRef = useRef(rowIds);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    rowsRef.current = rows;
    rowIdsRef.current = rowIds;
    onChangeRef.current = onChange;
  }, [rows, rowIds, onChange]);

  function updateCell(rowIndex: number, colId: string, value: string) {
    const next = rows.map((r, i) => (i === rowIndex ? { ...r, [colId]: value } : r));
    onChange(next);
  }

  /** For EvidenceCell's onChange only — called after an async upload resolves, so it must
   *  resolve `rowId` against the CURRENT rows/rowIds (via refs), never the stale snapshot
   *  closed over when the upload started. */
  function updateCellByStableId(rowId: string, colId: string, value: string) {
    const currentIndex = rowIdsRef.current.indexOf(rowId);
    if (currentIndex === -1) return; // that row was removed while the upload was in flight
    const next = rowsRef.current.map((r, i) => (i === currentIndex ? { ...r, [colId]: value } : r));
    onChangeRef.current(next);
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.id} className="whitespace-nowrap align-top">
                <div>{c.label}</div>
                {c.helpText && <div className="mt-0.5 whitespace-normal text-[11px] font-normal normal-case text-muted-foreground">{c.helpText}</div>}
              </TableHead>
            ))}
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={rowIds[i] ?? i}>
              {columns.map((c) => (
                <TableCell key={c.id} className="min-w-[140px]">
                  {c.type === "variance" ? (
                    <span className="text-sm tabular-nums text-muted-foreground">
                      ₹{((parseFloat(row.budgeted) || 0) - (parseFloat(row.actual) || 0)).toLocaleString("en-IN")}
                    </span>
                  ) : c.type === "evidence" ? (
                    <EvidenceCell
                      id={`${id}-${i}-${c.id}`}
                      value={row[c.id] ?? ""}
                      onChange={(v) => updateCellByStableId(rowIds[i], c.id, v)}
                      onUpload={onFileUpload ? (file) => onFileUpload(i, c.id, file) : undefined}
                    />
                  ) : c.type === "dropdown" && c.options ? (
                    <div className="space-y-1">
                      <DropdownField options={c.options} value={row[c.id] ?? ""} onChange={(v) => updateCell(i, c.id, v)} />
                      {c.otherTrigger?.includes(row[c.id] ?? "") && (
                        <Input
                          placeholder="Please specify"
                          value={row[`${c.id}Other`] ?? ""}
                          onChange={(e) => updateCell(i, `${c.id}Other`, e.target.value)}
                          className="h-8"
                        />
                      )}
                    </div>
                  ) : c.type === "checkbox" ? (
                    <CheckboxField id={`${id}-${i}-${c.id}`} checked={row[c.id] === "true"} onChange={(v) => updateCell(i, c.id, String(v))} />
                  ) : c.type === "text" ? (
                    // Client ask (table 3a, Section 3) — "being able to expand the textbox
                    // would be helpful" for grantees filling in longer free-text answers
                    // (Intervention Details etc.). A plain single-line Input never let anyone
                    // see more than ~20 characters at once. Applies to every plain "text"
                    // column in every repeatable table (not just 3a) since it's the exact same
                    // input everywhere — a drag handle (resize-y) plus field-sizing-content
                    // (Textarea's own default, grows with typed content in supporting
                    // browsers) let a grantee expand only the cells they actually need to.
                    <Textarea
                      value={row[c.id] ?? ""}
                      onChange={(e) => updateCell(i, c.id, e.target.value)}
                      className="min-h-8 resize-y py-1.5 text-sm"
                      rows={1}
                    />
                  ) : (
                    <Input
                      type={c.type === "number" || c.type === "currency" ? "number" : "date"}
                      value={row[c.id] ?? ""}
                      onChange={(e) => updateCell(i, c.id, e.target.value)}
                      className="h-8"
                    />
                  )}
                </TableCell>
              ))}
              <TableCell>
                <Button variant="ghost" size="icon-sm" onClick={() => onRemoveRow(i)}>
                  <Trash2 className="size-3.5 text-muted-foreground" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length + 1} className="py-6 text-center text-xs text-muted-foreground">
                No rows added yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="border-t border-border p-2">
        <Button variant="ghost" size="sm" onClick={onAddRow}>
          <Plus className="size-3.5" />
          Add row
        </Button>
      </div>
    </div>
  );
}

export function RepeatableRowsField({ columns, rows, onChange, id, label, onFileUpload }: RepeatableRowsFieldProps) {
  const [expanded, setExpanded] = useState(false);
  // crypto.randomUUID() rather than a ref-backed counter — this project's lint rules forbid
  // reading a ref during render, including inside a useState lazy initializer.
  const [rowIds, setRowIds] = useState<string[]>(() => rows.map(() => crypto.randomUUID()));

  function addRow() {
    setRowIds((ids) => [...ids, crypto.randomUUID()]);
    onChange([...rows, Object.fromEntries(columns.map((c) => [c.id, ""]))]);
  }

  function removeRow(rowIndex: number) {
    setRowIds((ids) => ids.filter((_, i) => i !== rowIndex));
    onChange(rows.filter((_, i) => i !== rowIndex));
  }

  return (
    <div>
      <div className="mb-1.5 flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setExpanded(true)}>
          <Maximize2 className="size-3.5" />
          Expand table
        </Button>
      </div>
      <RowsTable columns={columns} rows={rows} rowIds={rowIds} onChange={onChange} onAddRow={addRow} onRemoveRow={removeRow} id={id} onFileUpload={onFileUpload} />
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="flex max-h-[90vh] w-full max-w-[96vw] flex-col sm:max-w-[96vw]">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto">
            <RowsTable columns={columns} rows={rows} rowIds={rowIds} onChange={onChange} onAddRow={addRow} onRemoveRow={removeRow} id={`${id}-expanded`} onFileUpload={onFileUpload} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
