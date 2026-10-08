import { Building2, FolderKanban, IndianRupee, Wallet, Users, Target, TrendingUp, FileBarChart } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { IndiaMap } from "@/components/dashboard/india-map";
import { OrgSummaryTable } from "@/components/dashboard/org-summary-table";
import { DownloadReportButton } from "@/components/dashboard/download-report-button";
import { DonutChart } from "@/components/charts/donut-chart";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { ICON_ACCENTS, SERIES, STATUS } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { SHORT_THEME_LABEL } from "@/lib/theme-labels";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import {
  getPortfolioKpis,
  submissionStatusBreakdown,
  organisationStatusBreakdown,
  programmesByThematicArea,
  programmeCountByState,
  getPortfolioFinancials,
  outputAchievementByTheme,
  outcomeAchievementByTheme,
  portfolioImpactByLevel,
  PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN,
  PORTFOLIO_TOP_MECHANISMS,
  PORTFOLIO_SDG_BREAKDOWN,
  organisationSummaryRows,
} from "@/data/selectors";

export default function PortfolioOverviewPage() {
  const kpis = getPortfolioKpis();
  const submission = submissionStatusBreakdown();
  const orgStatus = organisationStatusBreakdown();
  const byTheme = programmesByThematicArea();
  const byState = programmeCountByState();
  const financials = getPortfolioFinancials();
  const outputByTheme = outputAchievementByTheme();
  const outcomeByTheme = outcomeAchievementByTheme();
  const impactByLevel = portfolioImpactByLevel();
  const rows = organisationSummaryRows();

  return (
    <>
      <Topbar
        title="Portfolio Overview"
        subtitle="Multi-organisation view across all programmes and thematic areas"
        actions={<DownloadReportButton />}
      />
      <FilterBar />

      <div className="space-y-5 p-6">
        <KpiRow>
          <KpiStatCard icon={Building2} label="Organisations" value={String(kpis.totalOrganisations)} color={ICON_ACCENTS[0]} />
          <KpiStatCard
            icon={FolderKanban}
            label="Programmes / Projects"
            value={String(kpis.totalProgrammes)}
            subStat={`${kpis.ongoingProgrammes} ongoing | ${kpis.completedProgrammes} completed`}
            color={ICON_ACCENTS[1]}
          />
          <KpiStatCard icon={IndianRupee} label="Total Grant Received" value={formatCr(kpis.totalGrantReceived)} subStat="from Rainmatter" color={ICON_ACCENTS[2]} />
          <KpiStatCard
            icon={Wallet}
            label="Total Expenditure"
            value={formatCr(kpis.totalExpenditure)}
            subStat={`${kpis.expenditurePctOfGrant}% of grant received`}
            color={ICON_ACCENTS[3]}
          />
          <KpiStatCard
            icon={Users}
            label="Total Beneficiaries"
            value={formatIndianNumber(kpis.totalBeneficiaries)}
            subStat={`Direct: ${formatIndianNumber(kpis.directBeneficiaries)} | Indirect: ${formatIndianNumber(kpis.indirectBeneficiaries)}`}
            color={ICON_ACCENTS[4]}
          />
          <KpiStatCard icon={Target} label="Overall Output Achievement" value={formatPercent(kpis.overallOutputAchievement)} color={ICON_ACCENTS[5]} />
          <KpiStatCard icon={FileBarChart} label="Overall Outcome Achievement" value={formatPercent(kpis.overallOutcomeAchievement)} color={ICON_ACCENTS[6]} />
          <KpiStatCard
            icon={TrendingUp}
            label="Impact Statements"
            value={String(kpis.totalImpactStatements)}
            subStat={`${kpis.observedImpactStatements} observed | ${kpis.emergingImpactStatements} emerging`}
            color={ICON_ACCENTS[7]}
          />
        </KpiRow>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ChartPanel title="Submission Status">
            <DonutChart
              centerValue={submission.total}
              centerLabel="Organisations"
              data={[
                { label: "Submitted", value: submission.submitted, color: STATUS.good },
                { label: "In Progress", value: submission.inProgress, color: STATUS.warning },
                { label: "Not Started", value: submission.notStarted, color: STATUS.muted },
              ]}
            />
          </ChartPanel>
          <ChartPanel title="Programmes by Thematic Area">
            <RankedBarChart data={byTheme.map((t) => ({ label: t.theme, value: t.count }))} />
          </ChartPanel>
          <ChartPanel title="Geographic Coverage">
            <IndiaMap mode="national" data={byState} />
          </ChartPanel>
          <ChartPanel title="Organisation Status">
            <DonutChart
              centerValue={orgStatus.total}
              centerLabel="Organisations"
              data={[
                { label: "Ongoing", value: orgStatus.ongoing, color: STATUS.good },
                { label: "Completed", value: orgStatus.completed, color: SERIES.planned },
              ]}
            />
          </ChartPanel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <ChartPanel title="Financial Overview (₹ Cr)">
            <GroupedBarChart
              categoryKey="category"
              data={financials.map((f) => ({
                category: SHORT_CATEGORY_LABEL[f.category as keyof typeof SHORT_CATEGORY_LABEL],
                budgeted: Number((f.budgeted / 1_00_00_000).toFixed(2)),
                actual: Number((f.actual / 1_00_00_000).toFixed(2)),
                variance: Number(((f.budgeted - f.actual) / 1_00_00_000).toFixed(2)),
              }))}
              series={[
                { key: "budgeted", label: "Budgeted", color: SERIES.planned },
                { key: "actual", label: "Actual Expenditure", color: SERIES.actual },
                { key: "variance", label: "Variance", color: SERIES.variance },
              ]}
              format="currency-cr"
            />
          </ChartPanel>
          <ChartPanel title="Output Achievement">
            <GroupedBarChart
              categoryKey="theme"
              data={outputByTheme.map((t) => ({ theme: SHORT_THEME_LABEL[t.theme], target: t.target, achieved: t.achieved }))}
              series={[
                { key: "target", label: "Target", color: SERIES.planned },
                { key: "achieved", label: "Achieved", color: SERIES.actual },
              ]}
              format="percent"
            />
          </ChartPanel>
          <ChartPanel title="Outcome Achievement">
            <GroupedBarChart
              categoryKey="theme"
              data={outcomeByTheme.map((t) => ({ theme: SHORT_THEME_LABEL[t.theme], target: t.target, achieved: t.achieved }))}
              series={[
                { key: "target", label: "Target", color: SERIES.planned },
                { key: "achieved", label: "Achieved", color: SERIES.actual },
              ]}
              format="percent"
            />
          </ChartPanel>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ChartPanel title="Outcomes by Category">
            <RankedBarChart data={PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN.map((c) => ({ label: c.category, value: c.count }))} />
          </ChartPanel>
          <ChartPanel title="Impact (Observed vs Anticipated)">
            <StackedBarChart
              categoryKey="level"
              data={impactByLevel.map((l) => ({ level: l.level, observed: l.observed, anticipated: l.anticipated }))}
              series={[
                { key: "observed", label: "Observed", color: SERIES.actual },
                { key: "anticipated", label: "Anticipated / Emerging", color: SERIES.slot4 },
              ]}
            />
          </ChartPanel>
          <ChartPanel title="Top Sustainability Mechanisms">
            <RankedBarChart data={PORTFOLIO_TOP_MECHANISMS.map((m) => ({ label: m.mechanism, value: m.count }))} />
          </ChartPanel>
          <ChartPanel title="SDG Alignment (No. of Programmes)">
            <RankedBarChart data={PORTFOLIO_SDG_BREAKDOWN.map((s) => ({ label: `SDG ${s.sdgNumber}`, value: s.count }))} />
          </ChartPanel>
        </div>

        <ChartPanel title="Organisation-wise Summary">
          <OrgSummaryTable rows={rows} />
        </ChartPanel>
      </div>
    </>
  );
}
