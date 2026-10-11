"use client";

import { useParams, notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug, liveGetDocumentsByOrg } from "@/lib/live-selectors";

export default function OrgDocumentsPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  const docs = liveGetDocumentsByOrg(dataset, org.id);

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Documents">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Document Name</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Uploaded On</TableHead>
              <TableHead>Uploaded By</TableHead>
              <TableHead>Version</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {docs.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="flex items-center gap-2 font-medium">
                  <FileText className="size-3.5 text-muted-foreground" />
                  {d.name}
                </TableCell>
                <TableCell className="text-muted-foreground">{d.section}</TableCell>
                <TableCell className="text-muted-foreground">{d.documentType}</TableCell>
                <TableCell className="text-muted-foreground">{d.uploadedOn}</TableCell>
                <TableCell className="text-muted-foreground">{d.uploadedBy}</TableCell>
                <TableCell className="text-muted-foreground">{d.version}</TableCell>
              </TableRow>
            ))}
            {docs.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                  No documents uploaded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
