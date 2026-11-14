"use client";

import { useState } from "react";
import { Plus, Trash2, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

function RowsTable({ columns, rows, onChange, id, onFileUpload }: Omit<RepeatableRowsFieldProps, "label">) {
  function updateCell(rowIndex: number, colId: string, value: string) {
    const next = rows.map((r, i) => (i === rowIndex ? { ...r, [colId]: value } : r));
    onChange(next);
  }

  function addRow() {
    onChange([...rows, Object.fromEntries(columns.map((c) => [c.id, ""]))]);
  }

  function removeRow(rowIndex: number) {
    onChange(rows.filter((_, i) => i !== rowIndex));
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
            <TableRow key={i}>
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
                      onChange={(v) => updateCell(i, c.id, v)}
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
                  ) : (
                    <Input
                      type={c.type === "number" || c.type === "currency" ? "number" : c.type === "date" ? "date" : "text"}
                      value={row[c.id] ?? ""}
                      onChange={(e) => updateCell(i, c.id, e.target.value)}
                      className="h-8"
                    />
                  )}
                </TableCell>
              ))}
              <TableCell>
                <Button variant="ghost" size="icon-sm" onClick={() => removeRow(i)}>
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
        <Button variant="ghost" size="sm" onClick={addRow}>
          <Plus className="size-3.5" />
          Add row
        </Button>
      </div>
    </div>
  );
}

export function RepeatableRowsField({ columns, rows, onChange, id, label, onFileUpload }: RepeatableRowsFieldProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <div className="mb-1.5 flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setExpanded(true)}>
          <Maximize2 className="size-3.5" />
          Expand table
        </Button>
      </div>
      <RowsTable columns={columns} rows={rows} onChange={onChange} id={id} onFileUpload={onFileUpload} />
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="flex max-h-[90vh] w-full max-w-[96vw] flex-col sm:max-w-[96vw]">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto">
            <RowsTable columns={columns} rows={rows} onChange={onChange} id={`${id}-expanded`} onFileUpload={onFileUpload} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
