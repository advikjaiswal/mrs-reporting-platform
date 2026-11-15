"use client";

import { useParams, notFound } from "next/navigation";
import Link from "next/link";
import { FileEdit } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug, liveGetProgrammesByOrg } from "@/lib/live-selectors";

export default function OrgSubmissionsPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  const programmes = liveGetProgrammesByOrg(dataset, org.id);
  const priorCompleted = programmes.some((p) => p.status === "Completed");

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Submission History">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reporting Period</TableHead>
              <TableHead>Form</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">{org.reportingYear}</TableCell>
              <TableCell className="text-muted-foreground">Annual Report — v1.0</TableCell>
              <TableCell>
                <SubmissionStatusBadge status={org.submissionStatus} />
              </TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm" render={<Link href={`/annual-report/${orgSlug}`} />} nativeButton={false}>
                  <FileEdit className="size-3.5" />
                  {org.submissionStatus === "Submitted" ? "View form" : "Continue form"}
                </Button>
              </TableCell>
            </TableRow>
            {priorCompleted && (
              <TableRow>
                <TableCell className="font-medium text-muted-foreground">2024–25</TableCell>
                <TableCell className="text-muted-foreground">Annual Report — v1.0</TableCell>
                <TableCell>
                  <SubmissionStatusBadge status="Submitted" />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" disabled>
                    Archived
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
