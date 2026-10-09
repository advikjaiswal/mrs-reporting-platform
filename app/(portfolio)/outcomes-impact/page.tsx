import { TrendingUp, Sparkles, CheckCircle2, Clock } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SERIES, ICON_ACCENTS } from "@/lib/chart-colors";
import { SHORT_THEME_LABEL } from "@/lib/theme-labels";
import { getPortfolioKpis, outcomeAchievementByTheme, allOutcomesJoined, allImpactJoined, portfolioImpactByLevel } from "@/data/selectors";

export default function OutcomesImpactPage() {
  const kpis = getPortfolioKpis();
  const byTheme = outcomeAchievementByTheme();
  const outcomes = allOutcomesJoined();
  const impact = allImpactJoined();
  const impactLevel = portfolioImpactByLevel();

  return (
    <>
      <Topbar title="Outcomes & Impact" subtitle="Changes resulting from activities, and the broader impact they're building toward" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={TrendingUp} label="Outcome Indicators" value={String(outcomes.length)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={CheckCircle2} label="Overall Outcome Achievement" value={`${kpis.overallOutcomeAchievement}%`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Sparkles} label="Impact Statements" value={String(kpis.totalImpactStatements)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Clock} label="Observed | Emerging" value={`${kpis.observedImpactStatements} | ${kpis.emergingImpactStatements}`} color={ICON_ACCENTS[3]} />
        </KpiRow>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ChartPanel title="Outcome Achievement by Thematic Area">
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
          <ChartPanel title="Impact Observed vs Anticipated, by Level">
            <StackedBarChart
              categoryKey="level"
              data={impactLevel.map((l) => ({ level: l.level, observed: l.observed, anticipated: l.anticipated }))}
              series={[
                { key: "observed", label: "Observed", color: SERIES.actual },
                { key: "anticipated", label: "Anticipated / Emerging", color: SERIES.slot4 },
              ]}
              height={220}
            />
          </ChartPanel>
        </div>

        <ChartPanel title="All Outcomes">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Outcome Observed</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Actual</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outcomes.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.orgName}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{o.category}</Badge>
                  </TableCell>
                  <TableCell className="max-w-sm text-muted-foreground">{o.outcomeObserved}</TableCell>
                  <TableCell className="text-right tabular-nums">{o.target}</TableCell>
                  <TableCell className="text-right tabular-nums">{o.actual}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel title="All Impact Statements">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Statement</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {impact.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">{i.orgName}</TableCell>
                  <TableCell>
                    <Badge variant={i.kind === "Observed" ? "default" : "outline"}>{i.kind}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{i.level}</TableCell>
                  <TableCell className="max-w-lg text-muted-foreground">{i.statement}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
