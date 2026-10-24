import Link from "next/link";
import { notFound } from "next/navigation";
import { FileEdit, Users, Target, TrendingUp, IndianRupee } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getScopedOrgBySlug, canEditRealOrg } from "@/lib/data/organisations";

export default async function RealOrgDetailPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const session = await requireSessionOrRedirect();
  const { orgSlug } = await params;
  const summary = await getScopedOrgBySlug(session.user, orgSlug);
  if (!summary) notFound();

  const { org, override } = summary;
  const canEdit = canEditRealOrg(session.user, org);

  return (
    <>
      <Topbar
        title={org.name}
        subtitle={`${org.orgType} · ${org.states.join(", ")} · ${org.reportingYear}`}
        actions={
          <Button render={<Link href={`/app/report/${org.slug}`} />} nativeButton={false}>
            <FileEdit className="size-3.5" />
            {canEdit ? "Open Annual Report" : "View Annual Report"}
          </Button>
        }
      />
      <div className="space-y-5 p-6">
        <div className="flex items-center gap-2">
          <SubmissionStatusBadge status={org.submissionStatus} />
          <span className="text-xs text-muted-foreground">for {org.reportingYear}</span>
        </div>

        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={IndianRupee} label="Grant Received" value={formatCr(org.grant.cumulativeReceived)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Users} label="Direct Beneficiaries" value={formatIndianNumber(org.beneficiaries.direct)} subStat={`${formatIndianNumber(org.beneficiaries.indirect)} indirect`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Target} label="Output Achievement" value={formatPercent(org.achievement.outputPct)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={TrendingUp} label="Outcome Achievement" value={formatPercent(org.achievement.outcomePct)} color={ICON_ACCENTS[3]} />
        </KpiRow>

        {override && override.financialLines.length > 0 && (
          <ChartPanel title="Financials (from submitted data)">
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
