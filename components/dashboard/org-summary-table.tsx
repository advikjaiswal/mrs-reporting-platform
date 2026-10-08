"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Download, Table2, BarChart3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmissionStatusBadge } from "./status-badge";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { previewToast } from "@/lib/preview-toast";
import { formatIndianNumber, formatPercent } from "@/lib/format";
import type { OrgSummaryRow } from "@/data/selectors";

export function OrgSummaryTable({ rows }: { rows: OrgSummaryRow[] }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"table" | "chart">("table");

  const filtered = rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search organisations..." className="pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => previewToast("Export")}>
            <Download className="size-3.5" />
            Export
          </Button>
          <div className="flex rounded-md border border-border p-0.5">
            <Button
              variant={view === "table" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              onClick={() => setView("table")}
            >
              <Table2 className="size-3.5" />
              Table View
            </Button>
            <Button
              variant={view === "chart" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              onClick={() => setView("chart")}
            >
              <BarChart3 className="size-3.5" />
              Chart View
            </Button>
          </div>
        </div>
      </div>

      {view === "table" ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Thematic Area</TableHead>
                <TableHead className="text-right">No. of Programmes</TableHead>
                <TableHead className="text-right">Grant Received (₹ Cr)</TableHead>
                <TableHead className="text-right">Expenditure (₹ Cr)</TableHead>
                <TableHead className="text-right">Beneficiaries (Direct | Indirect)</TableHead>
                <TableHead className="text-right">Output Ach. (%)</TableHead>
                <TableHead className="text-right">Outcome Ach. (%)</TableHead>
                <TableHead className="text-right">Impact Statements (Obs. | Ant.)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">View</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.slug}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-muted-foreground">{r.thematicAreas.join(", ")}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.programmeCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.grantReceivedCr.toFixed(1)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.expenditureCr.toFixed(1)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatIndianNumber(r.direct)} | {formatIndianNumber(r.indirect)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPercent(r.outputPct)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatPercent(r.outcomePct)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.observed} | {r.emerging}
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={r.submissionStatus as "Submitted" | "In Progress" | "Not Started"} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/organisations/${r.slug}`} className="text-xs font-medium text-primary hover:underline">
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <RankedBarChart data={filtered.map((r) => ({ label: r.name, value: r.grantReceivedCr }))} format="currency-cr" />
      )}
    </div>
  );
}
