"use client";

import { useState } from "react";
import { Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const PREVIEWABLE_IMAGE = /^image\//;
const PREVIEWABLE_PDF = "application/pdf";

/**
 * Documents section readability fix — the old "View" link just opened the raw attachment
 * URL in a new tab with `inline` disposition, which renders fine for a PDF/image but opens
 * blank or triggers a bare download for anything else (Word/Excel), with no clear way to
 * tell which outcome to expect. This renders an actual in-page preview for what the browser
 * can show (PDF, image), and a clear "can't preview this file type" message with a direct
 * Download button for everything else — so there's never a silently broken/blank preview.
 */
export function AttachmentActions({ id, filename, mimeType }: { id: string; filename: string; mimeType: string }) {
  const [open, setOpen] = useState(false);
  const viewUrl = `/api/attachments/${id}`;
  const downloadUrl = `/api/attachments/${id}?download=1`;
  const canPreview = PREVIEWABLE_IMAGE.test(mimeType) || mimeType === PREVIEWABLE_PDF;

  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
        <Eye className="size-3.5" />
        Preview
      </button>
      <a href={downloadUrl} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
        <Download className="size-3.5" />
        Download
      </a>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[90vh] w-full max-w-4xl flex-col">
          <DialogHeader>
            <DialogTitle className="break-words pr-6">{filename}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-muted/20">
            {canPreview ? (
              mimeType === PREVIEWABLE_PDF ? (
                <iframe src={viewUrl} title={filename} className="h-[75vh] w-full" />
              ) : (
                // next/image needs known dimensions (or `fill` + a sized container) and optimizes/
                // resizes — wrong fit for an arbitrary already-uploaded file of unknown dimensions
                // being shown at its actual resolution in a responsive preview dialog, not a
                // thumbnail. Low-traffic internal preview, not an LCP-critical path.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewUrl} alt={filename} className="mx-auto max-h-[75vh] max-w-full object-contain" />
              )
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  This file type ({mimeType || "unknown"}) can&apos;t be previewed in the browser — download it to view the full contents.
                </p>
                <Button size="sm" render={<a href={downloadUrl} />} nativeButton={false}>
                  <Download className="size-3.5" />
                  Download {filename}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
