"use client";

import { useParams, notFound } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug, liveGetRisksByOrg, liveAllMechanismsFor } from "@/lib/live-selectors";

export default function OrgSustainabilityRiskPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  const mechanisms = liveAllMechanismsFor(dataset, org.id);
  const risks = liveGetRisksByOrg(dataset, org.id);

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Sustainability Mechanisms">
        <div className="divide-y divide-border">
          {mechanisms.map((m) => (
            <div key={m.mechanism} className="flex items-start gap-3 py-3">
              {m.checked ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#0ca30c]" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground/40" />}
              <div>
                <p className="text-sm font-medium text-foreground">{m.mechanism}</p>
                <p className="text-xs text-muted-foreground">{m.description ?? "Not applicable to this organisation's current projects."}</p>
              </div>
            </div>
          ))}
        </div>
      </ChartPanel>

      <ChartPanel title="Risk & Mitigation">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Risk Type</TableHead>
              <TableHead>Risk Faced</TableHead>
              <TableHead>Mitigation</TableHead>
              <TableHead>Likelihood</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {risks.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-muted-foreground">{r.riskType}</TableCell>
                <TableCell className="max-w-xs font-medium">{r.riskFaced}</TableCell>
                <TableCell className="max-w-xs text-muted-foreground">{r.mitigation}</TableCell>
                <TableCell>
                  <Badge variant={r.likelihood === "High" ? "destructive" : r.likelihood === "Medium" ? "secondary" : "outline"}>{r.likelihood}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{r.status}</TableCell>
              </TableRow>
            ))}
            {risks.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-xs text-muted-foreground">
                  No risks reported this cycle.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
