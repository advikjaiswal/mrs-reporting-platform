import Link from "next/link";
import { notFound } from "next/navigation";
import { FileEdit, Users, Target, TrendingUp, IndianRupee, FolderKanban, Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS, SERIES } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getScopedOrgBySlug, canEditRealOrg } from "@/lib/data/organisations";
import { getOrgChartData } from "@/lib/data/dashboard-charts";
import { projectCountsFromAnswers } from "@/lib/data/project-counts";
import { InternalNotesCard } from "@/components/dashboard/internal-notes-card";
import { saveInternalNotesAction } from "@/app/app/admin/actions";
import type { FinancialCategory } from "@/types";

export default async function RealOrgDetailPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const session = await requireSessionOrRedirect();
  const { orgSlug } = await params;
  const summary = await getScopedOrgBySlug(session.user, orgSlug);
  if (!summary) notFound();

  const { org, override, submission } = summary;
  const canEdit = canEditRealOrg(session.user, org);
  const showInternalNotes = session.user.role !== "PARTNER_ORG" && submission;
  const boundSaveNotes = submission ? saveInternalNotesAction.bind(null, org.slug, submission.id) : undefined;
  const charts = getOrgChartData(summary);
  const hasImpact = charts && charts.impactByLevel.some((l) => l.observed > 0 || l.anticipated > 0);

  // Checklist follow-up #4 — "the number of projects, whether ongoing or completed, does
  // not show" on the org dashboard. Was prisma.programme.count(...) — switched to the same
  // a3.projects source the Impact Dashboard already uses (lib/data/project-counts.ts),
  // since nothing in the real submission flow ever writes a Programme row, so that count
  // showed 0 forever for any org added after the initial seed. Client-confirmed call: this
  // visibly zeroes out the old seed-data numbers for existing demo orgs that have no real
  // Section 3 submission data, in exchange for the count actually working going forward.
  const { total: totalProgrammes, ongoing: ongoingProgrammes, completed: completedProgrammes } = projectCountsFromAnswers(submission?.answers);

  return (
    <>
      <Topbar
        title={org.name}
        subtitle={`${org.orgType} · ${org.states.join(", ")} · ${org.reportingYear}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {submission && (
              <>
                <Button variant="outline" render={<a href={`/api/submissions/${submission.id}/pdf`} />} nativeButton={false} title="Download the complete submitted report as a PDF">
                  <Download className="size-3.5" />
                  PDF
                </Button>
                <Button
                  variant="outline"
                  render={<a href={`/app/export/submissions?view=answers&submissionId=${submission.id}&format=xlsx`} />}
                  nativeButton={false}
                  title="Download the complete submitted report as an Excel file"
                >
                  <Download className="size-3.5" />
                  XLSX
                </Button>
                <Button
                  variant="outline"
                  render={<a href={`/app/export/submissions?view=answers&submissionId=${submission.id}`} />}
                  nativeButton={false}
                  title="Download the complete submitted report as a CSV file"
                >
                  <Download className="size-3.5" />
                  CSV
                </Button>
              </>
            )}
            <Button render={<Link href={`/app/report/${org.slug}`} />} nativeButton={false}>
              <FileEdit className="size-3.5" />
              {canEdit ? "Open Annual Report" : "View Annual Report"}
            </Button>
          </div>
        }
      />
      <div className="space-y-5 p-6">
        <div className="flex items-center gap-2">
          <SubmissionStatusBadge status={org.submissionStatus} />
          <span className="text-xs text-muted-foreground">for {org.reportingYear}</span>
        </div>

        <KpiRow className="xl:grid-cols-5">
          <KpiStatCard
            icon={FolderKanban}
            label="Programmes / Projects"
            value={String(totalProgrammes)}
            subStat={`${ongoingProgrammes} ongoing · ${completedProgrammes} completed`}
            color={ICON_ACCENTS[4]}
          />
          <KpiStatCard icon={IndianRupee} label="Grant Received" value={formatCr(org.grant.cumulativeReceived)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Users} label="Direct Beneficiaries" value={formatIndianNumber(org.beneficiaries.direct)} subStat={`${formatIndianNumber(org.beneficiaries.indirect)} indirect`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Target} label="Output Achievement" value={formatPercent(org.achievement.outputPct)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={TrendingUp} label="Outcome Achievement" value={formatPercent(org.achievement.outcomePct)} color={ICON_ACCENTS[3]} />
        </KpiRow>

        {showInternalNotes && boundSaveNotes && <InternalNotesCard initialNotes={submission.internalNotes ?? ""} onSave={boundSaveNotes} />}

        {charts && (charts.financialOverview.length > 0 || hasImpact || charts.sdgBreakdown.length > 0) && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {charts.financialOverview.length > 0 && (
              <ChartPanel title="Financial Summary (₹ Lakh)" className="xl:col-span-1">
                <GroupedBarChart
                  categoryKey="category"
                  data={charts.financialOverview.map((f) => ({
                    category: SHORT_CATEGORY_LABEL[f.category as FinancialCategory] ?? f.category,
                    budgeted: Number((f.budgeted / 1_00_000).toFixed(1)),
                    actual: Number((f.actual / 1_00_000).toFixed(1)),
                  }))}
                  series={[
                    { key: "budgeted", label: "Budgeted", color: SERIES.planned },
                    { key: "actual", label: "Actual", color: SERIES.actual },
                  ]}
                />
              </ChartPanel>
            )}
            {hasImpact && (
              <ChartPanel title="Impact (Observed vs Anticipated)">
                <StackedBarChart
                  categoryKey="level"
                  data={charts.impactByLevel.map((l) => ({ level: l.level, observed: l.observed, anticipated: l.anticipated }))}
                  series={[
                    { key: "observed", label: "Observed", color: SERIES.actual },
                    { key: "anticipated", label: "Anticipated / Emerging", color: SERIES.slot4 },
                  ]}
                />
              </ChartPanel>
            )}
            {charts.sdgBreakdown.length > 0 && (
              <ChartPanel title="SDG Alignment">
                <RankedBarChart data={charts.sdgBreakdown.map((s) => ({ label: s.label, value: s.value }))} />
              </ChartPanel>
            )}
          </div>
        )}

        {override && override.financialLines.length > 0 && (
          <ChartPanel title="Financials — detail">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Budgeted</TableHead>
                  <TableHead>Actual</TableHead>
                  <TableHead>Variance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {override.financialLines.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>{f.category}</TableCell>
                    <TableCell>{formatCr(f.budgeted)}</TableCell>
                    <TableCell>{formatCr(f.actual)}</TableCell>
                    <TableCell className={f.actual > f.budgeted ? "text-destructive" : ""}>{formatCr(f.actual - f.budgeted)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ChartPanel>
        )}

        {override && override.sustainabilityMechanisms.length > 0 && (
          <ChartPanel title="Sustainability Mechanisms">
            <ul className="space-y-2 text-sm">
              {override.sustainabilityMechanisms.map((m) => (
                <li key={m.id} className="flex items-start gap-2">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#0ca30c]" />
                  <div>
                    <div className="font-medium">{m.mechanism}</div>
                    {m.description && <div className="text-xs text-muted-foreground">{m.description}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </ChartPanel>
        )}

        {override && override.risks.length > 0 && (
          <ChartPanel title="Risk & Mitigation">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Risk Type</TableHead>
                  <TableHead>Risk Faced</TableHead>
                  <TableHead>Mitigation</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {override.risks.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.riskType}</TableCell>
                    <TableCell className="max-w-xs truncate" title={r.riskFaced}>{r.riskFaced}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground" title={r.mitigation}>{r.mitigation}</TableCell>
                    <TableCell>{r.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ChartPanel>
        )}

        {!override && (
          <ChartPanel title="No submission yet">
            <p className="text-sm text-muted-foreground">
              This organisation has not submitted an Annual Report for {org.reportingYear} yet. {canEdit && "Open the Annual Report to get started."}
            </p>
          </ChartPanel>
        )}
      </div>
    </>
  );
}
