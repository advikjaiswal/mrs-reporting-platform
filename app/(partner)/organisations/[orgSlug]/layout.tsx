"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, History, FileEdit } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { BreadcrumbTrail } from "@/components/shell/breadcrumb-trail";
import { SectionTabs } from "@/components/shell/section-tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DownloadReportButton } from "@/components/dashboard/download-report-button";
import { PreviewActionButton } from "@/components/dashboard/preview-action-button";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug } from "@/lib/live-selectors";

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);

  if (ready && !org) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-sm font-medium text-foreground">No organisation found at this address.</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          This Portal only exists after an Annual Report has been submitted for it, and only in the browser that submitted it.
        </p>
        <Button render={<Link href="/organisations" />} nativeButton={false}>
          Back to Organisations
        </Button>
      </div>
    );
  }

  if (!org) return null;

  return (
    <AppShell
      brand="Impact Reporting"
      subBrand="Partner Portal"
      variant="partner"
      orgSlug={orgSlug}
      footer={{ initials: org.logoInitials, name: org.name, role: "Partner Organisation" }}
    >
      <div className="border-b border-border px-6 pb-4 pt-5">
        <BreadcrumbTrail items={[{ label: "Organisations", href: "/organisations" }, { label: org.name }]} />
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{org.name}</h1>
              {org.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_oklch,var(--chart-3),white_80%)] px-2 py-0.5 text-xs font-medium text-[#0f6b4a]">
                  <BadgeCheck className="size-3.5" />
                  Verified
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {org.thematicAreas.join(", ")} · {org.states.join(", ")} · Reporting Year: {org.reportingYear}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Select defaultValue={org.reportingYear}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={org.reportingYear}>{org.reportingYear}</SelectItem>
              </SelectContent>
            </Select>
            <PreviewActionButton label="View Previous Years">
              <History className="size-4" />
              View Previous Years
            </PreviewActionButton>
            <DownloadReportButton />
            <Button
              variant={org.submissionStatus === "Submitted" ? "outline" : "default"}
              render={<Link href={`/annual-report/${orgSlug}`} />}
              nativeButton={false}
            >
              <FileEdit className="size-4" />
              {org.submissionStatus === "Submitted" ? "View Annual Report" : org.submissionStatus === "In Progress" ? "Continue Annual Report" : "Fill Annual Report"}
            </Button>
          </div>
        </div>
      </div>
      <SectionTabs orgSlug={orgSlug} />
      <div className="flex-1">{children}</div>
    </AppShell>
  );
}
