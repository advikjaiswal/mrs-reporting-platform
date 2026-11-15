"use client";

import { useParams, notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { formatCr } from "@/lib/format";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug, liveGetProgrammesByOrg } from "@/lib/live-selectors";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border py-3 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export default function OrgGrantDetailsPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  const programmes = liveGetProgrammesByOrg(dataset, org.id);
  // A brand-new org (just registered, no programmes recorded yet) must not hit
  // Math.min/Math.max on an empty array — that silently returns Infinity/-Infinity,
  // which Math.min(...[]) === Infinity would have rendered as the literal string
  // "Infinity" for Grant Agreement Start. Array.prototype.every() is also vacuously
  // true on an empty array, which would have mislabelled a project-less org's status
  // as "Completed" (allCompleted checked first) instead of reflecting that there's
  // simply nothing recorded yet.
  const startYears = programmes.map((p) => p.startYear);
  const agreementStart = startYears.length > 0 ? Math.min(...startYears) : undefined;
  const agreementEndYears = programmes.map((p) => p.endYear).filter((y): y is number => y !== undefined);
  const agreementEnd = agreementEndYears.length > 0 ? Math.max(...agreementEndYears) : undefined;
  const allOngoing = programmes.length > 0 && programmes.every((p) => p.status === "Ongoing" || p.status === "Extended");
  const allCompleted = programmes.length > 0 && programmes.every((p) => p.status === "Completed");

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Grantee Organisation Details">
        <div>
          <Field label="Partner Grantee Organisation Name" value={org.name} />
          <Field label="Organisation Type" value={org.orgType} />
          <Field label="Thematic Area(s)" value={org.thematicAreas.join(", ")} />
          <Field label="Verification Status" value={org.verified ? "Verified" : "Pending verification"} />
          <Field label="State(s)" value={org.states.join(", ")} />
          <Field label="District(s)" value={org.districts.join(", ")} />
        </div>
      </ChartPanel>

      <ChartPanel title="Grant Agreement">
        <div>
          <Field label="Type of Funding" value="Project-Based" />
          <Field label="Grant Agreement Start" value={agreementStart ? String(agreementStart) : "—"} />
          <Field label="Grant Agreement End" value={agreementEnd ? String(agreementEnd) : "Ongoing"} />
          <Field label="Grant Year for Assessment" value={org.reportingYear} />
          <Field label="Total Funds Received this FY" value={formatCr(org.grant.cumulativeReceived)} />
          <Field label="Cumulative Grant Received" value={formatCr(org.grant.cumulativeReceived)} />
          <Field label="Cumulative Expenditure" value={formatCr(org.grant.cumulativeExpenditure)} />
          <Field
            label="Project Status"
            value={programmes.length === 0 ? "No projects recorded yet" : allCompleted ? "Completed" : allOngoing ? "Ongoing" : "Mixed — see Programmes"}
          />
        </div>
      </ChartPanel>
    </div>
  );
}
