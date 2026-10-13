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
  const [a14, setA14] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const stored = readStoredSubmission(orgSlug);
    setA14((stored?.answers.a14 as Record<string, unknown>) ?? null);
  }, [orgSlug]);

  if (ready && !org) notFound();
  if (!org) return null;

  const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="MCA Compliance">
        <p className="mb-3 text-xs text-muted-foreground">
          These fields feed directly into Rainmatter&apos;s CSR-2 and Board CSR reporting (★ marks MCA-mandatory fields).
        </p>
        <div>
          <Field label="Schedule VII head" value={str(a14?.scheduleViiHead, "Environmental sustainability")} mcaMandatory />
          <Field label="Mode of implementation" value={str(a14?.modeOfImplementation, "Direct")} mcaMandatory />
          <Field label="Local-area project (Section 135(5))" value={str(a14?.localAreaStatus, "No")} />
          <Field label="State(s)" value={str(a14?.states, org.states.join(", "))} mcaMandatory />
          <Field label="District(s)" value={str(a14?.districts, org.districts.join(", "))} mcaMandatory />
          <Field label="Direct beneficiaries" value={formatIndianNumber(org.beneficiaries.direct)} mcaMandatory />
          <Field label="Indirect beneficiaries" value={formatIndianNumber(org.beneficiaries.indirect)} />
          <Field label="CSR expenditure" value={str(a14?.csrExpenditure, "") ? formatCr(Number(a14!.csrExpenditure)) : formatCr(org.grant.cumulativeExpenditure)} mcaMandatory />
          <Field label="Unspent CSR account transfer" value={str(a14?.unspentCsrTransfer, "Not available")} />
          <Field label="Schedule VII fund transfer" value={str(a14?.scheduleViiFundTransfer, "Not applicable")} />
          <Field label="Cumulative project expenditure" value={formatCr(org.grant.cumulativeExpenditure)} />
          <Field label="Impact assessment status (Rule 8(3))" value={str(a14?.impactAssessmentStatus, org.grant.cumulativeReceived < 1_00_00_000 ? "Not applicable (< ₹1 Cr)" : "No")} />
        </div>
      </ChartPanel>
    </div>
  );
}
