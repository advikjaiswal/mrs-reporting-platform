import { Map, Building2, FolderKanban } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { IndiaMap } from "@/components/dashboard/india-map";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { formatIndianNumber } from "@/lib/format";
import { programmeCountByState, stateBreakdown } from "@/data/selectors";

export default function GeographicViewPage() {
  const byState = programmeCountByState();
  const breakdown = stateBreakdown();

  return (
    <>
      <Topbar title="Geographic View" subtitle="Programme coverage, reach and investment by state" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-3">
          <KpiStatCard icon={Map} label="States Covered" value={String(breakdown.length)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Building2} label="Most-Represented State" value={breakdown[0]?.state ?? "—"} subStat={`${breakdown[0]?.orgCount ?? 0} organisations`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={FolderKanban} label="Total Districts Reached" value={String(breakdown.reduce((s, r) => s + r.districtCount, 0))} color={ICON_ACCENTS[2]} />
        </KpiRow>

        <ChartPanel title="Programme Coverage">
          <IndiaMap mode="national" data={byState} />
        </ChartPanel>

        <ChartPanel title="State-wise Breakdown">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>State</TableHead>
                <TableHead className="text-right">Organisations</TableHead>
                <TableHead className="text-right">Programmes</TableHead>
                <TableHead className="text-right">Districts</TableHead>
                <TableHead className="text-right">Beneficiaries</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.map((row) => (
                <TableRow key={row.state}>
                  <TableCell className="font-medium">{row.state}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.orgCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.programmeCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.districtCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatIndianNumber(row.beneficiaries)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
