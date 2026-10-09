import { FileCheck2, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { complianceProfiles } from "@/data/selectors";

function YesNo({ value }: { value: boolean }) {
  return value ? <CheckCircle2 className="size-4 text-[#0ca30c]" /> : <AlertCircle className="size-4 text-muted-foreground/40" />;
}

export default function McaCompliancePage() {
  const profiles = complianceProfiles();
  const submitted = profiles.filter((p) => p.formStatus === "Submitted").length;
  const pending = profiles.filter((p) => p.formStatus === "Not Started").length;
  const docsComplete = profiles.filter((p) => p.requiredDocsUploaded).length;

  return (
    <>
      <Topbar title="MCA Compliance" subtitle="CSR-2 and Board CSR reporting readiness, tracked across every organisation" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={FileCheck2} label="Forms Submitted" value={String(submitted)} subStat={`of ${profiles.length}`} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Clock} label="Forms Pending" value={String(pending)} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={CheckCircle2} label="Required Docs Uploaded" value={String(docsComplete)} subStat={`of ${profiles.length}`} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={AlertCircle} label="MCA Fields Complete" value={String(profiles.filter((p) => p.mcaFieldsComplete).length)} subStat={`of ${profiles.length}`} color={ICON_ACCENTS[3]} />
        </KpiRow>

        <ChartPanel title="Compliance Status by Organisation">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Form Status</TableHead>
                <TableHead className="text-center">MCA Fields Complete</TableHead>
                <TableHead className="text-center">Required Docs Uploaded</TableHead>
                <TableHead>External Audit</TableHead>
                <TableHead>Impact Assessment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((p) => (
                <TableRow key={p.orgId}>
                  <TableCell className="font-medium">{p.orgName}</TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={p.formStatus} />
                  </TableCell>
                  <TableCell className="text-center">
                    <YesNo value={p.mcaFieldsComplete} />
                  </TableCell>
                  <TableCell className="text-center">
                    <YesNo value={p.requiredDocsUploaded} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.externalAuditStatus}</TableCell>
                  <TableCell className="text-muted-foreground">{p.impactAssessmentStatus}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
