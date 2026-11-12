"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOrgBySlug } from "@/data/selectors";
import { getCustomOrgBySlug, type CustomOrgRecord } from "@/lib/custom-orgs";

export default function AnnualReportLayout({ children }: { children: React.ReactNode }) {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const seedOrg = getOrgBySlug(orgSlug);
  const [customOrg, setCustomOrg] = useState<CustomOrgRecord | null>(null);
  const [checked, setChecked] = useState(false);

  // getCustomOrgBySlug reads localStorage, unavailable during SSR — a lazy useState
  // initializer would run on the server too (App Router "use client" components are still
  // SSR'd), returning null there while a guarded client-only initializer would compute the
  // real value immediately on hydration, mismatching the server HTML. Deferring to an effect
  // (server and first client render both show null/"Loading…", then this fills in) is the
  // hydration-safe version of this, not a lint false positive to code around.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!seedOrg) setCustomOrg(getCustomOrgBySlug(orgSlug));
    setChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgSlug]);

  if (checked && !seedOrg && !customOrg) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Leaf className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">This Annual Report link isn&apos;t recognised.</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          It may have been created on a different browser or device than this one. Start a fresh Annual Report below.
        </p>
        <Button className="mt-1" render={<Link href="/annual-report" />} nativeButton={false}>
          Start a new Annual Report
        </Button>
      </div>
    );
  }

  const displayName = seedOrg?.name ?? customOrg?.name ?? "";
  const reportingYear = seedOrg?.reportingYear ?? customOrg?.reportingYear ?? "";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Leaf className="size-3.5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-foreground">{reportingYear ? `Annual Impact Reporting FY ${reportingYear}` : "Annual Impact Reporting"}</p>
            <p className="text-xs text-muted-foreground">{displayName || "Loading…"}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" render={<Link href="/annual-report" />} nativeButton={false}>
          <ArrowLeft className="size-4" />
          Exit
        </Button>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}
