import { ShieldCheck, ShieldAlert, AlertTriangle } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { allSustainabilityJoined, allRisksJoined, PORTFOLIO_TOP_MECHANISMS } from "@/data/selectors";

export default function SustainabilityRiskPage() {
  const mechanisms = allSustainabilityJoined();
  const risks = allRisksJoined();
  const activeRisks = risks.filter((r) => r.status === "Active").length;

  return (
    <>
      <Topbar title="Sustainability &amp; Risk" subtitle="What keeps outcomes going after the grant ends, and what could get in the way" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-3">
          <KpiStatCard icon={ShieldCheck} label="Mechanisms in Use" value={String(mechanisms.length)} subStat="across the portfolio" color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={ShieldAlert} label="Risks Reported" value={String(risks.length)} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={AlertTriangle} label="Active Risks" value={String(activeRisks)} subStat="requiring follow-up" color={ICON_ACCENTS[3]} />
        </KpiRow>

        <ChartPanel title="Top Sustainability Mechanisms">
          <RankedBarChart data={PORTFOLIO_TOP_MECHANISMS.map((m) => ({ label: m.mechanism, value: m.count }))} height={200} />
        </ChartPanel>

        <ChartPanel title="Sustainability Mechanisms by Organisation">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Mechanism</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mechanisms.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.orgName}</TableCell>
                  <TableCell className="text-muted-foreground">{m.mechanism}</TableCell>
                  <TableCell className="max-w-lg text-muted-foreground">{m.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel title="Risk Register">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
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
                  <TableCell className="font-medium">{r.orgName}</TableCell>
                  <TableCell className="text-muted-foreground">{r.riskType}</TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">{r.riskFaced}</TableCell>
                  <TableCell className="max-w-xs text-muted-foreground">{r.mitigation}</TableCell>
                  <TableCell>
                    <Badge variant={r.likelihood === "High" ? "destructive" : r.likelihood === "Medium" ? "secondary" : "outline"}>{r.likelihood}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
