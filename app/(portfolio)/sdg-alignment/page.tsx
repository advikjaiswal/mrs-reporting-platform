import { Globe2 } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { allSdgJoined, PORTFOLIO_SDG_BREAKDOWN } from "@/data/selectors";
import { SDG_GOALS } from "@/types";

export default function SdgAlignmentPage() {
  const rows = allSdgJoined();
  const distinctSdgs = new Set(rows.map((r) => r.sdgNumber)).size;

  return (
    <>
      <Topbar title="SDG Alignment" subtitle="How the portfolio's programmes map to the UN Sustainable Development Goals" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-3">
          <KpiStatCard icon={Globe2} label="Distinct SDGs Addressed" value={String(distinctSdgs)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Globe2} label="SDG Alignment Rows" value={String(rows.length)} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Globe2} label="Programmes Mapped (Primary SDG)" value={String(PORTFOLIO_SDG_BREAKDOWN.reduce((s, r) => s + r.count, 0))} color={ICON_ACCENTS[2]} />
        </KpiRow>

        <ChartPanel title="Programmes by Primary SDG">
          <RankedBarChart data={PORTFOLIO_SDG_BREAKDOWN.map((s) => ({ label: `SDG ${s.sdgNumber} — ${SDG_GOALS.find((g) => g.number === s.sdgNumber)?.name}`, value: s.count }))} height={200} />
        </ChartPanel>

        <ChartPanel title="All SDG Alignment Rows">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>SDG Goal</TableHead>
                <TableHead>Relevant Target</TableHead>
                <TableHead>How Your Work Contributes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const goal = SDG_GOALS.find((g) => g.number === r.sdgNumber);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.orgName}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded text-[11px] font-semibold text-white" style={{ backgroundColor: goal?.color }}>
                          {r.sdgNumber}
                        </span>
                        <span>{goal?.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs text-muted-foreground">{r.relevantTarget}</TableCell>
                    <TableCell className="max-w-sm text-muted-foreground">{r.contribution}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
