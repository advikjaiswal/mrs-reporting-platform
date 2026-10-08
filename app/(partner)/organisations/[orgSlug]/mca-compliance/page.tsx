import { notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { formatCr, formatIndianNumber } from "@/lib/format";
import { getOrgBySlug } from "@/data/selectors";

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

export default async function OrgMcaCompliancePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="MCA Compliance">
        <p className="mb-3 text-xs text-muted-foreground">
          These fields feed directly into Rainmatter&apos;s CSR-2 and Board CSR reporting (★ marks MCA-mandatory fields).
        </p>
        <div>
          <Field label="Schedule VII head" value="Environmental sustainability" mcaMandatory />
          <Field label="Mode of implementation" value="Direct" mcaMandatory />
          <Field label="Local-area project (Section 135(5))" value="No" />
          <Field label="State(s)" value={org.states.join(", ")} mcaMandatory />
          <Field label="District(s)" value={org.districts.join(", ")} mcaMandatory />
          <Field label="Direct beneficiaries" value={formatIndianNumber(org.beneficiaries.direct)} mcaMandatory />
          <Field label="Indirect beneficiaries" value={formatIndianNumber(org.beneficiaries.indirect)} />
          <Field label="CSR expenditure" value={formatCr(org.grant.cumulativeExpenditure)} mcaMandatory />
          <Field label="Unspent CSR account transfer" value="Not available" />
          <Field label="Schedule VII fund transfer" value="Not applicable" />
          <Field label="Cumulative project expenditure" value={formatCr(org.grant.cumulativeExpenditure)} />
          <Field label="Impact assessment status (Rule 8(3))" value={org.grant.cumulativeReceived < 1_00_00_000 ? "Not applicable (< ₹1 Cr)" : "No"} />
        </div>
      </ChartPanel>
    </div>
  );
}
