import Link from "next/link";
import { FileText, Download } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getScopedAttachments } from "@/lib/data/documents";
import { getActiveSchemaVersion, sectionKeyFromCode } from "@/lib/data/forms";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function DocumentsLibraryPage() {
  const session = await requireSessionOrRedirect();
  const [attachments, schema] = await Promise.all([getScopedAttachments(session.user), getActiveSchemaVersion()]);

  const sectionTitleByKey = new Map((schema?.sections ?? []).map((s) => [sectionKeyFromCode(s.code), `${s.code}. ${s.title}`]));

  return (
    <>
      <Topbar title="Documents" subtitle="Every supporting document uploaded against your access scope (PRD §9) — Oracle Cloud DMS is out of scope for this pass; files live in Vercel Blob." />
      <div className="p-6">
        <ChartPanel title={`${attachments.length} document${attachments.length === 1 ? "" : "s"}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Organisation</TableHead>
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
                  <TableCell className="flex max-w-64 items-center gap-2">
                    <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium">{a.filename}</span>
                  </TableCell>
                  <TableCell>
                    <Link href={`/app/organisations/${a.organisation.slug}`} className="text-primary hover:underline">
                      {a.organisation.name}
                    </Link>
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
                    <a href={a.blobUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <Download className="size-3.5" />
                      View
                    </a>
                  </TableCell>
                </TableRow>
              ))}
              {attachments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-muted-foreground">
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
