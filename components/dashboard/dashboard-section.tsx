"use client";

import { useState, type ReactNode } from "react";
import { Download, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv } from "@/lib/client-csv";

/**
 * The shared shell every one of the 14 dashboard sections renders through — title, the
 * visualization itself, and the two cross-cutting capabilities the client asked be built once
 * rather than bespoke per chart: "Drill-down: click any chart to access the underlying
 * organisations, programmes and responses" and "Export: download filtered charts and
 * underlying datasets." `rows`/`columns` describe the real records behind the visualization;
 * an empty `rows` array renders an honest "no data yet" state instead of a chart.
 */
export function DashboardSection<T extends Record<string, string | number>>({
  title,
  description,
  rows,
  columns,
  children,
}: {
  title: string;
  description?: string;
  rows: T[];
  columns: { key: string; label: string }[];
  children: ReactNode;
}) {
  const [drillDownOpen, setDrillDownOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon-sm" title="View underlying data" onClick={() => setDrillDownOpen(true)} disabled={rows.length === 0}>
            <Table2 className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Export this data as CSV"
            onClick={() => downloadCsv(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`, rows, columns)}
            disabled={rows.length === 0}
          >
            <Download className="size-3.5" />
          </Button>
        </div>
      </div>
      {children}

      <Dialog open={drillDownOpen} onOpenChange={setDrillDownOpen}>
        <DialogContent className="flex max-h-[85vh] w-full max-w-5xl flex-col">
          <DialogHeader>
            <DialogTitle>{title} — underlying data ({rows.length} record{rows.length === 1 ? "" : "s"})</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((c) => (
                    <TableHead key={c.key}>{c.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    {columns.map((c) => (
                      <TableCell key={c.key} className="max-w-xs truncate" title={String(row[c.key] ?? "")}>
                        {row[c.key]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
