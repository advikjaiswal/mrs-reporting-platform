import Link from "next/link";
import { Building2, FolderKanban, IndianRupee, Wallet, Users, Target, TrendingUp, Sparkles, Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { DonutChart } from "@/components/charts/donut-chart";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ICON_ACCENTS, SERIES } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { SHORT_THEME_LABEL } from "@/lib/theme-labels";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getPortfolioKpis } from "@/lib/data/dashboard";
import { getScopedOrgSummaries, CURRENT_FY_LABEL } from "@/lib/data/organisations";
import { getPortfolioChartData } from "@/lib/data/dashboard-charts";
import { tierForGrant, TIER_LABEL, type GranteeTier } from "@/lib/data/tier";
import { PortfolioFilters } from "@/components/dashboard/portfolio-filters";
import { IndiaMap } from "@/components/dashboard/india-map";
import { prisma } from "@/lib/db/client";
import type { ThematicArea, FinancialCategory } from "@/types";

export default async function RealPortfolioPage({ searchParams }: { searchParams: Promise<{ theme?: string; tier?: string; year?: string; orgs?: string }> }) {
  const session = await requireSessionOrRedirect();
  const { theme, tier, year, orgs } = await searchParams;
  const selectedOrgSlugs = orgs ? new Set(orgs.split(",")) : null;

  const [allSummaries, annualPeriods] = await Promise.all([
    getScopedOrgSummaries(session.user),
    prisma.reportingPeriod.findMany({ where: { type: "ANNUAL" }, orderBy: { startsOn: "desc" } }),
  ]);

  // Reporting-year filter (checklist §6): getScopedOrgSummaries is always computed against the
  // current FY (CURRENT_FY_LABEL) — there is only one annual period seeded today, so selecting
  // any other year honestly shows "no data" rather than faking a second year's numbers.
  const yearMatches = !year || year === CURRENT_FY_LABEL;
  const summaries = yearMatches
    ? allSummaries.filter(
        (s) =>
          (!theme || s.org.thematicAreas.includes(theme as ThematicArea)) &&
          (!tier || tierForGrant(s.org.grant.cumulativeReceived) === tier) &&
          (!selectedOrgSlugs || selectedOrgSlugs.has(s.org.slug))
      )
    : [];

  const [kpis, charts] = await Promise.all([getPortfolioKpis(summaries), getPortfolioChartData(summaries)]);

  const availableThemes = [...new Set(allSummaries.flatMap((s) => s.org.thematicAreas))].sort();
  const tierOptions = (["A", "B", "C"] as GranteeTier[]).map((t) => ({ value: t, label: TIER_LABEL[t] }));
  const yearOptions = annualPeriods.map((p) => ({ value: p.label, label: p.label }));
  const orgOptions = allSummaries.map((s) => ({ slug: s.org.slug, name: s.org.name }));
  const exportQuery = new URLSearchParams({ ...(theme && { theme }), ...(tier && { tier }), ...(orgs && { orgs }) }).toString();

  const hasSubmissions = summaries.some((s) => s.org.submissionStatus === "Submitted");

  return (
    <>
      <Topbar
        title="Portfolio Overview"
        subtitle="Live data — every number and chart below comes from real submitted Annual Reports in your access scope."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" render={<a href={`/app/export/organisations${exportQuery ? `?${exportQuery}&` : "?"}format=xlsx`} />} nativeButton={false}>
              <Download className="size-3.5" />
              Analytics Summary XLSX
            </Button>
            <Button variant="outline" size="sm" render={<a href={`/app/export/organisations${exportQuery ? `?${exportQuery}` : ""}`} />} nativeButton={false}>
              <Download className="size-3.5" />
              Analytics Summary CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              render={<a href={`/app/export/submissions?view=answers&format=xlsx${orgs ? `&orgs=${orgs}` : ""}`} />}
              nativeButton={false}
              title="One row per organisation, one column per question — every answer submitted by the organisation(s) selected in the filter above"
            >
              <Download className="size-3.5" />
              Full Answers XLSX
            </Button>
            <Button
              variant="outline"
              size="sm"
              render={<a href={`/app/export/submissions?view=answers${orgs ? `&orgs=${orgs}` : ""}`} />}
              nativeButton={false}
              title="One row per organisation, one column per question — every answer submitted by the organisation(s) selected in the filter above"
            >
              <Download className="size-3.5" />
              Full Answers CSV
            </Button>
          </div>
        }
      />
      <PortfolioFilters themes={availableThemes} tiers={tierOptions} years={yearOptions} organisations={orgOptions} />
      <div className="space-y-5 p-6">
        <KpiRow>
          <KpiStatCard icon={Building2} label="Organisations" value={String(kpis.totalOrganisations)} color={ICON_ACCENTS[0]} />
          <KpiStatCard
            icon={FolderKanban}
            label="Programmes / Projects"
            value={String(kpis.totalProgrammes)}
            subStat={`${kpis.ongoingProgrammes} ongoing · ${kpis.completedProgrammes} completed`}
            color={ICON_ACCENTS[1]}
          />
          <KpiStatCard icon={IndianRupee} label="Total Grant Received" value={formatCr(kpis.totalGrantReceived)} color={ICON_ACCENTS[2]} />
          <KpiStatCard
            icon={Wallet}
            label="Total Expenditure"
            value={formatCr(kpis.totalExpenditure)}
            subStat={`${kpis.expenditurePctOfGrant}% of grant received`}
            color={ICON_ACCENTS[3]}
          />
          <KpiStatCard icon={Users} label="Total Beneficiaries" value={formatIndianNumber(kpis.totalBeneficiaries)} color={ICON_ACCENTS[4]} />
          <KpiStatCard icon={Target} label="Output Achievement" value={formatPercent(kpis.overallOutputAchievement)} color={ICON_ACCENTS[5]} />
          <KpiStatCard icon={TrendingUp} label="Outcome Achievement" value={formatPercent(kpis.overallOutcomeAchievement)} color={ICON_ACCENTS[6]} />
          <KpiStatCard
            icon={Sparkles}
            label="Submissions"
            value={`${kpis.submissionStatus.submitted}/${kpis.submissionStatus.total}`}
            subStat={`${kpis.submissionStatus.inProgress} in progress`}
            color={ICON_ACCENTS[7]}
          />
        </KpiRow>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ChartPanel title="Submission Status">
            <DonutChart centerValue={kpis.totalOrganisations} centerLabel="Organisations" data={charts.submissionStatus} />
          </ChartPanel>
          <ChartPanel title="Programmes by Thematic Area">
            <RankedBarChart data={charts.programmesByTheme} />
          </ChartPanel>
          <ChartPanel title="Organisation Status">
            <DonutChart centerValue={kpis.totalOrganisations} centerLabel="Organisations" data={charts.organisationStatus} />
          </ChartPanel>
          <ChartPanel title="SDG Alignment (No. of Organisations)">
            {charts.sdgBreakdown.length > 0 ? (
              <RankedBarChart data={charts.sdgBreakdown} />
            ) : (
              <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No SDG data submitted yet.</p>
            )}
          </ChartPanel>
        </div>

        {hasSubmissions && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ChartPanel title="Financial Overview (₹ Cr)">
              {charts.financialOverview.length > 0 ? (
                <GroupedBarChart
                  categoryKey="category"
                  data={charts.financialOverview.map((f) => ({
                    category: SHORT_CATEGORY_LABEL[f.category as FinancialCategory] ?? f.category,
                    budgeted: Number((f.budgeted / 1_00_00_000).toFixed(2)),
                    actual: Number((f.actual / 1_00_00_000).toFixed(2)),
                  }))}
                  series={[
                    { key: "budgeted", label: "Budgeted", color: SERIES.planned },
                    { key: "actual", label: "Actual Expenditure", color: SERIES.actual },
                  ]}
                  format="currency-cr"
                />
              ) : (
                <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No financial data submitted yet.</p>
              )}
            </ChartPanel>
            <ChartPanel title="Output Achievement by Theme">
              {charts.outputAchievementByTheme.length > 0 ? (
                <GroupedBarChart
                  categoryKey="theme"
                  data={charts.outputAchievementByTheme.map((t) => ({ theme: SHORT_THEME_LABEL[t.theme as ThematicArea] ?? t.theme, target: t.target, achieved: t.achieved }))}
                  series={[
                    { key: "target", label: "Target", color: SERIES.planned },
                    { key: "achieved", label: "Achieved", color: SERIES.actual },
                  ]}
                  format="percent"
                />
              ) : (
                <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No output data submitted yet.</p>
              )}
            </ChartPanel>
            <ChartPanel title="Outcome Achievement by Theme">
              {charts.outcomeAchievementByTheme.length > 0 ? (
                <GroupedBarChart
                  categoryKey="theme"
                  data={charts.outcomeAchievementByTheme.map((t) => ({ theme: SHORT_THEME_LABEL[t.theme as ThematicArea] ?? t.theme, target: t.target, achieved: t.achieved }))}
                  series={[
                    { key: "target", label: "Target", color: SERIES.planned },
                    { key: "achieved", label: "Achieved", color: SERIES.actual },
                  ]}
                  format="percent"
                />
              ) : (
                <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No outcome data submitted yet.</p>
              )}
            </ChartPanel>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ChartPanel title="Grantee Tier Breakdown">
            {charts.tierBreakdown.length > 0 ? (
              <DonutChart centerValue={summaries.length} centerLabel="Organisations" data={charts.tierBreakdown} />
            ) : (
              <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No organisations match the current filters.</p>
            )}
          </ChartPanel>
          <ChartPanel title="Geographic Coverage">
            {charts.geographicCoverage.length > 0 ? (
              <IndiaMap mode="national" data={charts.geographicCoverage} legendLabel="Organisations per state" />
            ) : (
              <p className="flex h-full min-h-32 items-center justify-center text-xs text-muted-foreground">No organisations match the current filters.</p>
            )}
          </ChartPanel>
        </div>

        {hasSubmissions && (charts.topMechanisms.length > 0 || charts.topRisks.length > 0) && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {charts.topMechanisms.length > 0 && (
              <ChartPanel title="Top Sustainability Mechanisms">
                <RankedBarChart data={charts.topMechanisms} />
              </ChartPanel>
            )}
            {charts.topRisks.length > 0 && (
              <ChartPanel title="Top Risks Reported">
                <RankedBarChart data={charts.topRisks} />
              </ChartPanel>
            )}
          </div>
        )}

        <ChartPanel title="Organisations in your scope">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Direct Beneficiaries</TableHead>
                <TableHead>Output Achievement</TableHead>
                <TableHead>Grant Received</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.map(({ org }) => (
                <TableRow key={org.id}>
                  <TableCell>
                    <Link href={`/app/organisations/${org.slug}`} className="font-medium text-primary hover:underline">
                      {org.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={org.submissionStatus} />
                  </TableCell>
                  <TableCell>{formatIndianNumber(org.beneficiaries.direct)}</TableCell>
                  <TableCell>{formatPercent(org.achievement.outputPct)}</TableCell>
                  <TableCell>{formatCr(org.grant.cumulativeReceived)}</TableCell>
                </TableRow>
              ))}
              {summaries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    {theme || tier || year ? "No organisations match the current filters." : "No organisations in your access scope yet."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
