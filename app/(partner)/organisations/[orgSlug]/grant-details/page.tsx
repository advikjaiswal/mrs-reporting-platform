import { notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { formatCr } from "@/lib/format";
import { getOrgBySlug, getProgrammesByOrg } from "@/data/selectors";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border py-3 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export default async function OrgGrantDetailsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const programmes = getProgrammesByOrg(org.id);
  const agreementStart = Math.min(...programmes.map((p) => p.startYear));
  const agreementEndYears = programmes.map((p) => p.endYear).filter((y): y is number => y !== undefined);
  const agreementEnd = agreementEndYears.length > 0 ? Math.max(...agreementEndYears) : undefined;
  const allOngoing = programmes.every((p) => p.status === "Ongoing" || p.status === "Extended");
  const allCompleted = programmes.every((p) => p.status === "Completed");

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
          <Field label="Grant Agreement Start" value={String(agreementStart)} />
          <Field label="Grant Agreement End" value={agreementEnd ? String(agreementEnd) : "Ongoing"} />
          <Field label="Grant Year for Assessment" value={org.reportingYear} />
          <Field label="Total Funds Received this FY" value={formatCr(org.grant.cumulativeReceived)} />
          <Field label="Cumulative Grant Received" value={formatCr(org.grant.cumulativeReceived)} />
          <Field label="Cumulative Expenditure" value={formatCr(org.grant.cumulativeExpenditure)} />
          <Field label="Project Status" value={allCompleted ? "Completed" : allOngoing ? "Ongoing" : "Mixed — see Programmes"} />
        </div>
      </ChartPanel>
    </div>
  );
}
