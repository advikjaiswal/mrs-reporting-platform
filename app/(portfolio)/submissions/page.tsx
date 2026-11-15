import Link from "next/link";
import { ClipboardList, CheckCircle2, Clock, CircleDashed } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { organisations } from "@/data/organisations";
import { submissionStatusBreakdown } from "@/data/selectors";

export default function SubmissionsPage() {
  const breakdown = submissionStatusBreakdown();

  return (
    <>
      <Topbar title="Submissions" subtitle="Annual Report submission status for every partner organisation, FY 2025–26" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-3">
          <KpiStatCard icon={CheckCircle2} label="Submitted" value={String(breakdown.submitted)} subStat={`of ${breakdown.total}`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={Clock} label="In Progress" value={String(breakdown.inProgress)} color={ICON_ACCENTS[3]} />
          <KpiStatCard icon={CircleDashed} label="Not Started" value={String(breakdown.notStarted)} color={ICON_ACCENTS[5]} />
        </KpiRow>

        <ChartPanel title="Submission Tracker">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Reporting Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organisations.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="flex items-center gap-2 font-medium">
                    <ClipboardList className="size-3.5 shrink-0 text-muted-foreground" />
                    {o.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{o.reportingYear}</TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={o.submissionStatus} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" render={<Link href={`/annual-report/${o.slug}`} />} nativeButton={false}>
                      {o.submissionStatus === "Submitted" ? "View form" : o.submissionStatus === "In Progress" ? "Continue form" : "Fill form"}
                    </Button>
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
