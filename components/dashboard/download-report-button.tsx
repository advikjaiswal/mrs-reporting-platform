"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { previewToast } from "@/lib/preview-toast";

export function DownloadReportButton() {
  return (
    <Button onClick={() => previewToast("Download Report")}>
      <Download className="size-4" />
      Download Report
    </Button>
  );
}
