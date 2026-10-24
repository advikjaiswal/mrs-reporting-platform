import Link from "next/link";
import { Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";
import { orgScopeWhere } from "@/lib/authz/scope";

const DISPLAY_STATUS = {
  SUBMITTED: "Submitted",
  LOCKED: "Submitted",
  DRAFT: "In Progress",
  RETURNED: "In Progress",
} as const;

export default async function SubmissionsPage() {
  const session = await requireSessionOrRedirect();
  const submissions = await prisma.submission.findMany({
    where: { organisation: orgScopeWhere(session.user) },
    include: { organisation: { select: { name: true, slug: true } }, reportingPeriod: true, submittedBy: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <Topbar
        title="Submissions"
        subtitle="Every Annual Report submission within your access scope."
        actions={
          <Button variant="outline" size="sm" render={<a href="/app/export/submissions" />} nativeButton={false}>
            <Download className="size-3.5" />
            Export CSV
          </Button>
        }
      />
      <div className="p-6">
        <ChartPanel title={`${submissions.length} submission${submissions.length === 1 ? "" : "s"}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted By</TableHead>
                <TableHead>Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <Link href={`/app/report/${s.organisation.slug}`} className="font-medium text-primary hover:underline">
                      {s.organisation.name}
                    </Link>
                  </TableCell>
                  <TableCell>{s.reportingPeriod.label}</TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={DISPLAY_STATUS[s.status as keyof typeof DISPLAY_STATUS] ?? "Not Started"} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{s.submittedBy?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.updatedAt.toLocaleDateString("en-IN")}</TableCell>
                </TableRow>
              ))}
              {submissions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    No submissions yet.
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
