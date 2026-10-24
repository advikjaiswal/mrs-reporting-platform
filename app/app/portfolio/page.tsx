import Link from "next/link";
import { Building2, FolderKanban, IndianRupee, Wallet, Users, Target, TrendingUp, Sparkles, Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { Button } from "@/components/ui/button";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getPortfolioKpis } from "@/lib/data/dashboard";
import { getScopedOrgSummaries } from "@/lib/data/organisations";

export default async function RealPortfolioPage() {
  const session = await requireSessionOrRedirect();
  const [kpis, summaries] = await Promise.all([getPortfolioKpis(session.user), getScopedOrgSummaries(session.user)]);

  return (
    <>
      <Topbar
        title="Portfolio Overview"
        subtitle="Live data — every number below comes from real submitted Annual Reports in your access scope."
        actions={
          <Button variant="outline" size="sm" render={<a href="/app/export/organisations" />} nativeButton={false}>
            <Download className="size-3.5" />
            Export CSV
          </Button>
        }
      />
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
                    No organisations in your access scope yet.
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
