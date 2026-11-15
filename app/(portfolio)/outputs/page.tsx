import { Target, CheckCircle2, Users } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { InlineMeter } from "@/components/charts/inline-meter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SERIES, ICON_ACCENTS } from "@/lib/chart-colors";
import { SHORT_THEME_LABEL } from "@/lib/theme-labels";
import { formatIndianNumber } from "@/lib/format";
import { allOutputsJoined, outputAchievementByTheme, getPortfolioKpis } from "@/data/selectors";

export default function OutputsPage() {
  const outputs = allOutputsJoined();
  const byTheme = outputAchievementByTheme();
  const kpis = getPortfolioKpis();
  const totalBeneficiaries = outputs.reduce((s, o) => s + o.beneficiaryCount, 0);

  return (
    <>
      <Topbar title="Outputs" subtitle="What the portfolio delivered this year, against target, across every organisation" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={Target} label="Output Indicators" value={String(outputs.length)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={CheckCircle2} label="Overall Achievement" value={`${kpis.overallOutputAchievement}%`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Users} label="Beneficiaries Reached" value={formatIndianNumber(totalBeneficiaries)} subStat="across tracked indicators" color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Target} label="Thematic Areas" value={String(byTheme.length)} color={ICON_ACCENTS[3]} />
        </KpiRow>

        <ChartPanel title="Output Achievement by Thematic Area">
          <GroupedBarChart
            categoryKey="theme"
            data={byTheme.map((t) => ({ theme: SHORT_THEME_LABEL[t.theme], target: t.target, achieved: t.achieved }))}
            series={[
              { key: "target", label: "Target", color: SERIES.planned },
              { key: "achieved", label: "Achieved", color: SERIES.actual },
            ]}
            format="percent"
          />
        </ChartPanel>

        <ChartPanel title="All Output Indicators">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Indicator</TableHead>
                <TableHead>Stakeholder Type</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Actual</TableHead>
                <TableHead className="text-right">% Achieved</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outputs.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.orgName}</TableCell>
                  <TableCell className="text-muted-foreground">{o.indicator}</TableCell>
                  <TableCell className="text-muted-foreground">{o.stakeholderType}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualTarget)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualActual)}</TableCell>
                  <TableCell className="text-right">
                    <InlineMeter pct={o.annualTarget > 0 ? Math.round((o.annualActual / o.annualTarget) * 100) : 0} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
