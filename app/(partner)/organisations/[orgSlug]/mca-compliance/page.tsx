"use client";

import { useEffect, useState } from "react";
import { useParams, notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { formatCr, formatIndianNumber } from "@/lib/format";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug } from "@/lib/live-selectors";
import { readStoredSubmission } from "@/lib/submission-storage";

function Field({ label, value, mcaMandatory }: { label: string; value: string; mcaMandatory?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border py-3 last:border-0">
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {mcaMandatory && <span className="text-[#9c6b25]">★</span>}
        {label}
      </span>
      <span className="text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export default function OrgMcaCompliancePage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  const [a1, setA1] = useState<Record<string, unknown> | null>(null);

  // readStoredSubmission reads localStorage, unavailable during SSR — see the layout for
  // this route group for the full reasoning on why this needs an effect, not a lazy
  // useState initializer (hydration mismatch risk).
  useEffect(() => {
    const stored = readStoredSubmission(orgSlug);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setA1((stored?.answers.a1 as Record<string, unknown>) ?? null);
  }, [orgSlug]);

  if (ready && !org) notFound();
  if (!org) return null;

  const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);
  const scheduleViiHead = Array.isArray(a1?.scheduleViiHead) && a1.scheduleViiHead.length > 0 ? a1.scheduleViiHead.join("; ") : "Environmental sustainability";
  const impactAssessed = a1?.iaByInternalTeam === true || a1?.iaByExternalAgency === true;

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="MCA Compliance">
        <p className="mb-3 text-xs text-muted-foreground">
          These fields feed directly into Rainmatter&apos;s CSR-2 and Board CSR reporting.
        </p>
        <div>
          <Field label="Schedule VII head(s)" value={scheduleViiHead} />
          <Field label="Mode of implementation" value={str(a1?.modeOfImplementation, "Direct")} />
          <Field label="State(s)" value={org.states.join(", ")} />
          <Field label="District(s)" value={org.districts.join(", ")} />
          <Field label="Direct beneficiaries" value={formatIndianNumber(org.beneficiaries.direct)} />
          <Field label="Indirect beneficiaries" value={formatIndianNumber(org.beneficiaries.indirect)} />
          <Field label="Cumulative project expenditure" value={formatCr(org.grant.cumulativeExpenditure)} />
          <Field
            label="Impact assessment status (Rule 8(3))"
            value={impactAssessed ? "Yes" : org.grant.cumulativeReceived < 1_00_00_000 ? "Not applicable (< ₹1 Cr)" : "No"}
          />
        </div>
      </ChartPanel>
    </div>
  );
}
