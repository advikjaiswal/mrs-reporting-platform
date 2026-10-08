import { notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatIndianNumber } from "@/lib/format";
import { getOrgBySlug, getOutcomesByOrg, getImpactByOrg, getProgrammesByOrg } from "@/data/selectors";

export default async function OrgOutcomesImpactPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const outcomes = getOutcomesByOrg(org.id);
  const impact = getImpactByOrg(org.id);
  const programmes = getProgrammesByOrg(org.id);
  const programmeName = (id: string) => programmes.find((p) => p.id === id)?.name ?? "—";

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Outcomes Observed">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Outcome Observed</TableHead>
              <TableHead className="text-right">Target</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead>Evidence</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outcomes.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="text-muted-foreground">{programmeName(o.programmeId)}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{o.category}</Badge>
                </TableCell>
                <TableCell className="max-w-xs">{o.outcomeObserved}</TableCell>
                <TableCell className="text-right tabular-nums">{o.target}</TableCell>
                <TableCell className="text-right tabular-nums">{o.actual}</TableCell>
                <TableCell className="max-w-[160px] truncate text-muted-foreground">{o.evidence}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ChartPanel>

      <ChartPanel title="Impact Statements">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Status</TableHead>
              <TableHead>Level</TableHead>
              <TableHead>Stakeholder Type</TableHead>
              <TableHead className="text-right">Beneficiaries</TableHead>
              <TableHead>Statement</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {impact.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <Badge variant={i.kind === "Observed" ? "default" : "outline"}>{i.kind}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{i.level}</TableCell>
                <TableCell className="text-muted-foreground">{i.stakeholderType}</TableCell>
                <TableCell className="text-right tabular-nums">{i.beneficiaryCount > 0 ? formatIndianNumber(i.beneficiaryCount) : "—"}</TableCell>
                <TableCell className="max-w-md">{i.statement}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
