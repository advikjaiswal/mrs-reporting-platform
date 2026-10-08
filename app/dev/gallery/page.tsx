import { DonutChart } from "@/components/charts/donut-chart";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { InlineMeter } from "@/components/charts/inline-meter";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { IndiaMap } from "@/components/dashboard/india-map";
import { OrgSummaryTable } from "@/components/dashboard/org-summary-table";
import { Building2, IndianRupee, Target } from "lucide-react";
import { SERIES, STATUS } from "@/lib/chart-colors";
import {
  getPortfolioKpis,
  submissionStatusBreakdown,
  programmesByThematicArea,
  getPortfolioFinancials,
  organisationSummaryRows,
  PORTFOLIO_SDG_BREAKDOWN,
  PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN,
  portfolioImpactByLevel,
} from "@/data/selectors";
import { formatCr } from "@/lib/format";

export default function GalleryPage() {
  const kpis = getPortfolioKpis();
  const submission = submissionStatusBreakdown();
  const theme = programmesByThematicArea();
  const fin = getPortfolioFinancials();
  const rows = organisationSummaryRows();
  const impactLevel = portfolioImpactByLevel();

  return (
    <div className="space-y-8 p-8">
      <h1 className="text-2xl font-bold">Component Gallery (dev only — deleted before final QA)</h1>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">KPI Row</h2>
        <KpiRow>
          <KpiStatCard icon={Building2} label="Organisations" value={String(kpis.totalOrganisations)} color={SERIES.planned} />
          <KpiStatCard icon={IndianRupee} label="Total Grant Received" value={formatCr(kpis.totalGrantReceived)} color={SERIES.variance} />
          <KpiStatCard icon={Target} label="Overall Output Achievement" value={`${kpis.overallOutputAchievement}%`} subStat="target vs achieved" color={SERIES.slot4} />
        </KpiRow>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Filter Bar</h2>
        <div className="rounded-md border border-border">
          <FilterBar />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
          <RankedBarChart data={theme.map((t) => ({ label: t.theme, value: t.count }))} />
        </ChartPanel>

        <ChartPanel title="Financial Overview (₹ Cr)">
          <GroupedBarChart
            categoryKey="category"
            data={fin.map((f) => ({ category: f.category.split(" ")[0], budgeted: f.budgeted / 1_00_00_000, actual: f.actual / 1_00_00_000 }))}
            series={[
              { key: "budgeted", label: "Budgeted", color: SERIES.planned },
              { key: "actual", label: "Actual Expenditure", color: SERIES.actual },
            ]}
            format="currency-cr"
          />
        </ChartPanel>

        <ChartPanel title="Impact (Observed vs Anticipated)">
          <StackedBarChart
            categoryKey="level"
            data={impactLevel.map((l) => ({ level: l.level, observed: l.observed, anticipated: l.anticipated }))}
            series={[
              { key: "observed", label: "Observed", color: SERIES.actual },
              { key: "anticipated", label: "Anticipated / Emerging", color: SERIES.slot4 },
            ]}
          />
        </ChartPanel>

        <ChartPanel title="Outcomes by Category (converted from donut — see plan §06)">
          <RankedBarChart data={PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN.map((c) => ({ label: c.category, value: c.count }))} />
        </ChartPanel>

        <ChartPanel title="SDG Alignment (converted from donut)">
          <RankedBarChart data={PORTFOLIO_SDG_BREAKDOWN.map((s) => ({ label: `SDG ${s.sdgNumber}`, value: s.count }))} />
        </ChartPanel>

        <ChartPanel title="Geographic Coverage (national)">
          <IndiaMap mode="national" data={[{ state: "Karnataka", count: 2 }, { state: "Tamil Nadu", count: 1 }, { state: "Uttarakhand", count: 3 }, { state: "Odisha", count: 2 }]} />
        </ChartPanel>

        <ChartPanel title="Geographic Coverage (state detail)">
          <IndiaMap mode="state" callouts={[{ state: "Karnataka", districts: 2, programmes: 1 }, { state: "Tamil Nadu", districts: 3, programmes: 1 }]} />
        </ChartPanel>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Misc</h2>
        <div className="flex items-center gap-6 rounded-md border border-border p-4">
          <InlineMeter pct={92} />
          <InlineMeter pct={65} />
          <InlineMeter pct={40} />
          <SubmissionStatusBadge status="Submitted" />
          <SubmissionStatusBadge status="In Progress" />
          <SubmissionStatusBadge status="Not Started" />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Org Summary Table</h2>
        <OrgSummaryTable rows={rows} />
      </section>
    </div>
  );
}
