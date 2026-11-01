import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AttachmentActions } from "@/components/dashboard/attachment-actions";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getScopedAttachments, getOrgForDocuments } from "@/lib/data/documents";
import { getActiveSchemaVersion, sectionKeyFromCode } from "@/lib/data/forms";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function OrgDocumentsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const session = await requireSessionOrRedirect();
  const { orgSlug } = await params;
  const org = await getOrgForDocuments(session.user, orgSlug);
  if (!org) notFound();

  const [attachments, schema] = await Promise.all([getScopedAttachments(session.user, org.id), getActiveSchemaVersion()]);
  const sectionTitleByKey = new Map((schema?.sections ?? []).map((s) => [sectionKeyFromCode(s.code), `${s.code}. ${s.title}`]));

  return (
    <>
      <Topbar title={`${org.name} — Documents`} subtitle="Supporting documents uploaded through this organisation's Annual Report (PRD §9)." />
      <div className="p-6">
        <ChartPanel title={`${attachments.length} document${attachments.length === 1 ? "" : "s"}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Size</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {attachments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="max-w-xs">
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <span className="break-words font-medium">{a.filename}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{sectionTitleByKey.get(a.sectionId) ?? a.sectionId}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">
                      {a.documentType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{a.uploadedBy.name}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{a.uploadedAt.toLocaleDateString("en-IN")}</TableCell>
                  <TableCell className="text-muted-foreground">{formatSize(a.sizeBytes)}</TableCell>
                  <TableCell>
                    <AttachmentActions id={a.id} filename={a.filename} mimeType={a.mimeType} />
                  </TableCell>
                </TableRow>
              ))}
              {attachments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                    No documents uploaded yet.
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
