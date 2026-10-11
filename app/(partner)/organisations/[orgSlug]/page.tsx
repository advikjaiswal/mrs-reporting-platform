"use client";

import { useParams, notFound } from "next/navigation";
import { FolderKanban, Users, IndianRupee, Wallet, Target, TrendingUp, Sparkles, CheckCircle2, Clock } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { IndiaMap } from "@/components/dashboard/india-map";
import { ProjectStatusDot } from "@/components/dashboard/status-badge";
import { InlineMeter } from "@/components/charts/inline-meter";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ICON_ACCENTS, SERIES } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import { useLiveDataset } from "@/lib/use-live-dataset";
import {
  liveGetOrgBySlug,
  liveGetProgrammesByOrg,
  liveGetOutputsByOrg,
  liveOutcomesByCategory,
  liveGetImpactByOrg,
  liveImpactByLevel,
  liveSdgBreakdown,
  liveGetDocumentsByOrg,
  liveTopMechanismsForOrg,
  liveTopRisksForOrg,
  liveOrgFinancialSummary,
} from "@/lib/live-selectors";
import { SDG_GOALS } from "@/types";

export default function PartnerOverviewPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, liveOrgIds, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;
  const isLive = liveOrgIds.has(org.id);

  const programmes = liveGetProgrammesByOrg(dataset, org.id);
  const outputs = liveGetOutputsByOrg(dataset, org.id).slice(0, 4);
  const outcomeCats = liveOutcomesByCategory(dataset, org.id).filter((c) => c.achievedPct > 0);
  const impact = liveGetImpactByOrg(dataset, org.id);
  const impactLevel = liveImpactByLevel(dataset, org.id);
  const sdgCounts = liveSdgBreakdown(dataset, org.id);
  const docs = liveGetDocumentsByOrg(dataset, org.id).slice(0, 4);
  const mechanisms = liveTopMechanismsForOrg(dataset, org.id, orgSlug, isLive);
  const topRisks = liveTopRisksForOrg(dataset, org.id, orgSlug, isLive);
  const financialLines = liveOrgFinancialSummary(dataset, org.id);

  return (
    <div className="space-y-5 p-6">
      <KpiRow className="xl:grid-cols-7">
        <KpiStatCard
          icon={FolderKanban}
          label="Projects"
          value={String(programmes.length)}
          subStat={`${programmes.filter((p) => p.status === "Ongoing").length} ongoing | ${programmes.filter((p) => p.status === "Completed").length} completed`}
          color={ICON_ACCENTS[0]}
        />
        <KpiStatCard
          icon={Users}
          label="Total Beneficiaries"
          value={formatIndianNumber(org.beneficiaries.direct + org.beneficiaries.indirect)}
          subStat={`Direct: ${formatIndianNumber(org.beneficiaries.direct)} | Indirect: ${formatIndianNumber(org.beneficiaries.indirect)}`}
          color={ICON_ACCENTS[1]}
        />
        <KpiStatCard icon={IndianRupee} label="Total Grant Received" value={formatCr(org.grant.cumulativeReceived)} subStat="Cumulative" color={ICON_ACCENTS[2]} />
        <KpiStatCard
          icon={Wallet}
          label="Total Expenditure"
          value={formatCr(org.grant.cumulativeExpenditure)}
          subStat={`${org.grant.cumulativeReceived > 0 ? Math.round((org.grant.cumulativeExpenditure / org.grant.cumulativeReceived) * 100) : 0}% of grant received`}
          color={ICON_ACCENTS[3]}
        />
        <KpiStatCard icon={Target} label="Overall Output Achievement" value={formatPercent(org.achievement.outputPct)} color={ICON_ACCENTS[5]} />
        <KpiStatCard icon={TrendingUp} label="Overall Outcome Achievement" value={formatPercent(org.achievement.outcomePct)} color={ICON_ACCENTS[6]} />
        <KpiStatCard
          icon={Sparkles}
          label="Impact Statements"
          value={String(org.impactStatements.observed + org.impactStatements.emerging)}
          subStat={`${org.impactStatements.observed} observed | ${org.impactStatements.emerging} emerging`}
          color={ICON_ACCENTS[7]}
        />
      </KpiRow>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartPanel title="Project / Intervention Overview" action={{ label: "View All", href: `/organisations/${orgSlug}/outputs` }}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project / Intervention</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Start</TableHead>
                <TableHead>End</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {programmes.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>
                    <ProjectStatusDot status={p.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.location[0]?.state}</TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{p.startYear}</TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{p.endYear ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel title="Financial Summary (₹ Lakh)" action={{ label: "View Details", href: `/organisations/${orgSlug}/financials` }}>
          <GroupedBarChart
            categoryKey="category"
            data={financialLines.map((l) => ({
              category: SHORT_CATEGORY_LABEL[l.category as keyof typeof SHORT_CATEGORY_LABEL],
              budgeted: Number((l.budgeted / 1_00_000).toFixed(1)),
              actual: Number((l.actual / 1_00_000).toFixed(1)),
              variance: Number(((l.budgeted - l.actual) / 1_00_000).toFixed(1)),
            }))}
            series={[
              { key: "budgeted", label: "Budgeted", color: SERIES.planned },
              { key: "actual", label: "Actual", color: SERIES.actual },
              { key: "variance", label: "Variance", color: SERIES.variance },
            ]}
            format="currency-lakh"
            height={220}
          />
        </ChartPanel>

        <ChartPanel title="Geographic Coverage" action={{ label: "View Map", href: `/organisations/${orgSlug}/mca-compliance` }}>
          <IndiaMap
            mode="state"
            callouts={org.states.map((state) => ({
              state,
              districts: org.districts.length ? Math.max(1, Math.round(org.districts.length / org.states.length)) : 1,
              programmes: programmes.filter((p) => p.location.some((l) => l.state === state)).length,
            }))}
          />
        </ChartPanel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartPanel title="Outputs" action={{ label: "View Details", href: `/organisations/${orgSlug}/outputs` }}>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            <MiniStat icon={Target} value={org.outputRollup.totalTargets} label="Total Targets" />
            <MiniStat icon={CheckCircle2} value={org.outputRollup.achieved} label="Achieved" />
            <MiniStat value={`${org.outputRollup.totalTargets > 0 ? Math.round((org.outputRollup.achieved / org.outputRollup.totalTargets) * 100) : 0}%`} label="Achievement Rate" />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Top Output Indicators</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Actual</TableHead>
                <TableHead className="text-right">% Achieved</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outputs.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.indicator}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualTarget)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatIndianNumber(o.annualActual)}</TableCell>
                  <TableCell className="text-right">
                    <InlineMeter pct={o.annualTarget > 0 ? Math.round((o.annualActual / o.annualTarget) * 100) : 0} />
                  </TableCell>
                </TableRow>
              ))}
              {outputs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                    No output indicators recorded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel title="Outcomes" action={{ label: "View Details", href: `/organisations/${orgSlug}/outcomes-impact` }}>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            <MiniStat icon={TrendingUp} value={org.outcomeRollup.totalIndicators} label="Outcome Indicators" />
            <MiniStat icon={CheckCircle2} value={org.outcomeRollup.achieved} label="Achieved" />
            <MiniStat value={`${org.outcomeRollup.totalIndicators > 0 ? Math.round((org.outcomeRollup.achieved / org.outcomeRollup.totalIndicators) * 100) : 0}%`} label="Achievement Rate" />
          </div>
          <RankedBarChart data={outcomeCats.map((c) => ({ label: c.category, value: c.achievedPct }))} format="percent" />
        </ChartPanel>

        <ChartPanel title="Impact" action={{ label: "View Details", href: `/organisations/${orgSlug}/outcomes-impact` }}>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            <MiniStat icon={Sparkles} value={impact.length} label="Impact Statements" />
            <MiniStat icon={CheckCircle2} value={org.impactStatements.observed} label="Observed" />
            <MiniStat icon={Clock} value={org.impactStatements.emerging} label="Anticipated / Emerging" />
          </div>
          <StackedBarChart
            categoryKey="level"
            data={impactLevel.map((l) => ({ level: l.level, observed: l.observed, anticipated: l.anticipated }))}
            series={[
              { key: "observed", label: "Observed", color: SERIES.actual },
              { key: "anticipated", label: "Anticipated / Emerging", color: SERIES.slot4 },
            ]}
          />
        </ChartPanel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartPanel title="Sustainability & Risk" action={{ label: "View Details", href: `/organisations/${orgSlug}/sustainability-risk` }}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Top Sustainability Mechanisms (No. of Projects)</p>
              {mechanisms.length > 0 ? (
                <RankedBarChart data={mechanisms.map((m) => ({ label: m.mechanism, value: m.count }))} height={160} />
              ) : (
                <p className="py-8 text-center text-xs text-muted-foreground">No mechanisms reported this cycle.</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Top Risks Reported (No. of Projects)</p>
              {topRisks.length > 0 ? (
                <RankedBarChart data={topRisks.map((r) => ({ label: r.risk, value: r.count }))} height={160} />
              ) : (
                <p className="py-8 text-center text-xs text-muted-foreground">No risks reported this cycle.</p>
              )}
            </div>
          </div>
        </ChartPanel>

        <ChartPanel title="SDG Alignment" action={{ label: "View Details", href: `/organisations/${orgSlug}/sdg-alignment` }}>
          {sdgCounts.length > 0 ? (
            <DonutChart
              centerValue={sdgCounts.length}
              centerLabel="SDGs"
              data={sdgCounts.map((s, i) => ({
                label: `SDG ${s.sdgNumber} (${SDG_GOALS.find((g) => g.number === s.sdgNumber)?.name ?? ""})`,
                value: s.count,
                color: SDG_GOALS.find((g) => g.number === s.sdgNumber)?.color ?? ICON_ACCENTS[i % ICON_ACCENTS.length],
              }))}
            />
          ) : (
            <p className="py-8 text-center text-xs text-muted-foreground">No SDGs recorded yet.</p>
          )}
        </ChartPanel>

        <ChartPanel title="Recent Documents" action={{ label: "View All", href: `/organisations/${orgSlug}/documents` }}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document Name</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Uploaded On</TableHead>
                <TableHead>Uploaded By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="text-muted-foreground">{d.section}</TableCell>
                  <TableCell className="text-muted-foreground">{d.uploadedOn}</TableCell>
                  <TableCell className="text-muted-foreground">{d.uploadedBy}</TableCell>
                </TableRow>
              ))}
              {docs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                    No documents uploaded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, value, label }: { icon?: React.ComponentType<{ className?: string }>; value: string | number; label: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/40 py-2">
      {Icon && <Icon className="mx-auto mb-1 size-3.5 text-muted-foreground" />}
      <p className="text-sm font-semibold tabular-nums text-foreground">{value}</p>
      <p className="text-[10px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}
