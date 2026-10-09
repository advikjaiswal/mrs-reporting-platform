"use client";

import { FileBarChart, FileSpreadsheet, FileCheck2, Globe2, ShieldAlert, Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { previewToast } from "@/lib/preview-toast";

const REPORTS = [
  { title: "Portfolio Summary Report", description: "KPIs, financials, outputs, outcomes and impact across all organisations — the full Portfolio Overview as a PDF.", icon: FileBarChart, lastGenerated: "1 Apr 2026" },
  { title: "Financial Statement", description: "Budget vs. actual vs. variance by expenditure category, portfolio-wide and per organisation.", icon: FileSpreadsheet, lastGenerated: "1 Apr 2026" },
  { title: "MCA / CSR-2 Compliance Report", description: "Schedule VII heads, mode of implementation, beneficiary counts and CSR expenditure, formatted for Board CSR reporting.", icon: FileCheck2, lastGenerated: "28 Mar 2026" },
  { title: "SDG Alignment Report", description: "Every programme's SDG contributions, grouped by goal.", icon: Globe2, lastGenerated: "28 Mar 2026" },
  { title: "Sustainability & Risk Report", description: "Active sustainability mechanisms and the current risk register across the portfolio.", icon: ShieldAlert, lastGenerated: "15 Mar 2026" },
];

export default function ReportsPage() {
  return (
    <>
      <Topbar title="Reports" subtitle="Generate and download structured reports from the portfolio's live data" />
      <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((r) => (
          <Card key={r.title}>
            <CardContent className="flex h-full flex-col gap-3 pt-2">
              <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                <r.icon className="size-4.5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{r.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{r.description}</p>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-[11px] text-muted-foreground">Last generated {r.lastGenerated}</span>
                <Button size="sm" variant="outline" onClick={() => previewToast(`Download: ${r.title}`)}>
                  <Download className="size-3.5" />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
