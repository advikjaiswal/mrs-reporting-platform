import { notFound } from "next/navigation";
import { Target, CheckCircle2 } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { InlineMeter } from "@/components/charts/inline-meter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { formatIndianNumber, formatPercent } from "@/lib/format";
import { getOrgBySlug, getOutputsByOrg, getProgrammesByOrg } from "@/data/selectors";

export default async function OrgOutputsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const outputs = getOutputsByOrg(org.id);
  const programmes = getProgrammesByOrg(org.id);
  const programmeName = (id: string) => programmes.find((p) => p.id === id)?.name ?? "—";

  return (
    <div className="space-y-5 p-6">
      <KpiRow className="xl:grid-cols-3">
        <KpiStatCard icon={Target} label="Total Targets" value={String(org.outputRollup.totalTargets)} color={ICON_ACCENTS[0]} />
        <KpiStatCard icon={CheckCircle2} label="Achieved" value={String(org.outputRollup.achieved)} color={ICON_ACCENTS[1]} />
        <KpiStatCard
          icon={Target}
          label="Achievement Rate"
          value={formatPercent(Math.round((org.outputRollup.achieved / org.outputRollup.totalTargets) * 100))}
          color={ICON_ACCENTS[5]}
        />
      </KpiRow>

      <ChartPanel title="Output Indicators">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project / Intervention</TableHead>
              <TableHead>Indicator</TableHead>
              <TableHead>Stakeholder Type</TableHead>
              <TableHead className="text-right">Beneficiaries</TableHead>
              <TableHead className="text-right">Target</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">% Achieved</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outputs.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="text-muted-foreground">{programmeName(o.programmeId)}</TableCell>
                <TableCell className="font-medium">{o.indicator}</TableCell>
                <TableCell className="text-muted-foreground">{o.stakeholderType}</TableCell>
                <TableCell className="text-right tabular-nums">{o.beneficiaryCount > 0 ? formatIndianNumber(o.beneficiaryCount) : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualTarget)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualActual)}</TableCell>
                <TableCell className="text-right">
                  <InlineMeter pct={Math.round((o.annualActual / o.annualTarget) * 100)} />
                </TableCell>
              </TableRow>
            ))}
            {outputs.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-6 text-center text-xs text-muted-foreground">
                  No output indicators recorded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
