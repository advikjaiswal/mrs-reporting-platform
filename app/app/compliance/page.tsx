import Link from "next/link";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FileCheck2, Clock, FileX, RotateCcw } from "lucide-react";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getComplianceSummary } from "@/lib/data/dashboard";

const STATUS_LABEL: Record<string, string> = {
  SUBMITTED: "Submitted",
  LOCKED: "Submitted",
  DRAFT: "In Progress",
  RETURNED: "Returned for Correction",
  NOT_STARTED: "Not Started",
};

export default async function CompliancePage() {
  const session = await requireSessionOrRedirect();
  const summary = await getComplianceSummary(session.user);

  return (
    <>
      <Topbar title="Compliance" subtitle="PRD §11.9 — submission status and MCA-mandatory field completion across your access scope." />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={FileCheck2} label="Submitted" value={String(summary.submitted)} subStat={`of ${summary.totalOrgs}`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Clock} label="In Progress (Draft)" value={String(summary.draft)} color={ICON_ACCENTS[3]} />
          <KpiStatCard icon={FileX} label="Not Started" value={String(summary.pending)} color={ICON_ACCENTS[6]} />
          <KpiStatCard icon={RotateCcw} label="Returned for Correction" value={String(summary.returned)} color={ICON_ACCENTS[4]} />
        </KpiRow>

        <ChartPanel title="MCA-mandatory field completion, by organisation">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>MCA Completion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.rows.map((r) => (
                <TableRow key={r.orgSlug}>
                  <TableCell>
                    <Link href={`/app/organisations/${r.orgSlug}`} className="font-medium text-primary hover:underline">
                      {r.orgName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{STATUS_LABEL[r.status] ?? r.status}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString("en-IN") : "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={r.mcaCompletionPct} className="h-1.5 w-24" />
                      <span className="text-xs text-muted-foreground">{r.mcaCompletionPct}%</span>
                    </div>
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
