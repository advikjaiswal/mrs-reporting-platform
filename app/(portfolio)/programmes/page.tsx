import { FolderKanban, CircleDot, CheckCircle2, Hourglass } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { ProgrammesTable } from "@/components/dashboard/programmes-table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { allProgrammesJoined, programmesByThematicArea, getPortfolioKpis } from "@/data/selectors";

export default function ProgrammesPage() {
  const programmes = allProgrammesJoined();
  const byTheme = programmesByThematicArea();
  const kpis = getPortfolioKpis();
  const extended = programmes.filter((p) => p.status === "Extended").length;

  return (
    <>
      <Topbar title="Programmes / Projects" subtitle="Every programme and intervention across the portfolio" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={FolderKanban} label="Total Programmes" value={String(programmes.length)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={CircleDot} label="Ongoing" value={String(kpis.ongoingProgrammes - extended)} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={CheckCircle2} label="Completed" value={String(kpis.completedProgrammes)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Hourglass} label="Extended" value={String(extended)} color={ICON_ACCENTS[3]} />
        </KpiRow>

        <ChartPanel title="Programmes by Thematic Area">
          <RankedBarChart data={byTheme.map((t) => ({ label: t.theme, value: t.count }))} height={180} />
        </ChartPanel>

        <ChartPanel title="All Programmes">
          <ProgrammesTable programmes={programmes} />
        </ChartPanel>
      </div>
    </>
  );
}
