"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownField } from "./select-field";
import { CheckboxField } from "./checkbox-field";
import type { FormFieldColumn } from "@/types";

type RowData = Record<string, string>;

interface RepeatableRowsFieldProps {
  columns: FormFieldColumn[];
  rows: RowData[];
  onChange: (rows: RowData[]) => void;
  id: string;
}

export function RepeatableRowsField({ columns, rows, onChange, id }: RepeatableRowsFieldProps) {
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
              <TableHead key={c.id} className="whitespace-nowrap">
                {c.label}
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
                  {c.type === "dropdown" && c.options ? (
                    <DropdownField options={c.options} value={row[c.id] ?? ""} onChange={(v) => updateCell(i, c.id, v)} />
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
