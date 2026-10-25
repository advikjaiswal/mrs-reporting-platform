import type { RealOrgSummary } from "./organisations";
import { prisma } from "@/lib/db/client";
import { THEMATIC_TO_DISPLAY } from "./thematic";
import { tierForGrant, type GranteeTier } from "./tier";
import { STATUS, CATEGORICAL_SEQUENCE } from "@/lib/chart-colors";
import type { ThematicArea } from "@/types/common";
import { THEMATIC_AREAS } from "@/types/common";

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * Everything the real Portfolio Overview's charts need, computed from real
 * submitted data + real Programme rows. Takes an already-scoped (and
 * optionally dashboard-filtered) summaries array rather than re-fetching, so
 * every chart on the page agrees with the KPI row on the exact same set of
 * organisations (checklist §6 "filters for reporting year, tier and project").
 */
export async function getPortfolioChartData(summaries: RealOrgSummary[]) {
  const orgIds = summaries.map((s) => s.org.id);

  // Submission status donut
  const submissionStatus = [
    { label: "Submitted", value: summaries.filter((s) => s.org.submissionStatus === "Submitted").length, color: STATUS.good },
    { label: "In Progress", value: summaries.filter((s) => s.org.submissionStatus === "In Progress").length, color: STATUS.warning },
    { label: "Not Started", value: summaries.filter((s) => s.org.submissionStatus === "Not Started").length, color: STATUS.muted },
  ].filter((d) => d.value > 0);

  // Organisation status donut — an org counts as Completed only once every one of its real Programme rows is Completed
  const programmesForStatus = await prisma.programme.findMany({ where: { organisationId: { in: orgIds } }, select: { organisationId: true, status: true } });
  const programmesByOrg = new Map<string, string[]>();
  for (const p of programmesForStatus) {
    const list = programmesByOrg.get(p.organisationId) ?? [];
    list.push(p.status);
    programmesByOrg.set(p.organisationId, list);
  }
  const orgStatusCounts = { ongoing: 0, completed: 0 };
  for (const id of orgIds) {
    const statuses = programmesByOrg.get(id) ?? [];
    const allCompleted = statuses.length > 0 && statuses.every((s) => s === "COMPLETED");
    if (allCompleted) orgStatusCounts.completed++;
    else orgStatusCounts.ongoing++;
  }
  const organisationStatus = [
    { label: "Ongoing", value: orgStatusCounts.ongoing, color: STATUS.good },
    { label: "Completed", value: orgStatusCounts.completed, color: CATEGORICAL_SEQUENCE[0] },
  ].filter((d) => d.value > 0);

  // Programmes by thematic area (ranked bar) — real Programme rows
  const programmes = await prisma.programme.findMany({ where: { organisationId: { in: orgIds } }, select: { thematicArea: true } });
  const byTheme = new Map<ThematicArea, number>();
  for (const p of programmes) {
    const label = THEMATIC_TO_DISPLAY[p.thematicArea];
    byTheme.set(label, (byTheme.get(label) ?? 0) + 1);
  }
  const programmesByTheme = THEMATIC_AREAS.map((t) => ({ label: t, value: byTheme.get(t) ?? 0 })).filter((d) => d.value > 0);

  // Financial overview — budgeted vs actual, summed by category across all submitted reports in scope
  const financialByCategory = new Map<string, { budgeted: number; actual: number }>();
  for (const s of summaries) {
    for (const line of s.override?.financialLines ?? []) {
      const entry = financialByCategory.get(line.category) ?? { budgeted: 0, actual: 0 };
      entry.budgeted += line.budgeted;
      entry.actual += line.actual;
      financialByCategory.set(line.category, entry);
    }
  }
  const financialOverview = [...financialByCategory.entries()].map(([category, v]) => ({ category, budgeted: v.budgeted, actual: v.actual }));

  // Output / outcome achievement by theme — average % achieved among orgs reporting in that theme
  function achievementByTheme(pct: (s: RealOrgSummary) => number | null) {
    return THEMATIC_AREAS.map((theme) => {
      const inTheme = summaries.filter((s) => s.org.thematicAreas.includes(theme));
      const values = inTheme.map(pct).filter((v): v is number => v !== null && v > 0);
      if (values.length === 0) return null;
      return { theme, target: 100, achieved: average(values) };
    }).filter((d): d is { theme: ThematicArea; target: number; achieved: number } => d !== null);
  }
  const outputAchievementByTheme = achievementByTheme((s) => (s.org.submissionStatus === "Submitted" ? s.org.achievement.outputPct : null));
  const outcomeAchievementByTheme = achievementByTheme((s) => (s.org.submissionStatus === "Submitted" ? s.org.achievement.outcomePct : null));

  // SDG alignment — count of organisations contributing to each SDG goal
  const sdgCounts = new Map<number, number>();
  for (const s of summaries) {
    const seen = new Set<number>();
    for (const sdg of s.override?.sdgAlignments ?? []) {
      if (sdg.sdgNumber && !seen.has(sdg.sdgNumber)) {
        seen.add(sdg.sdgNumber);
        sdgCounts.set(sdg.sdgNumber, (sdgCounts.get(sdg.sdgNumber) ?? 0) + 1);
      }
    }
  }
  const sdgBreakdown = [...sdgCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([sdgNumber, count]) => ({ label: `SDG ${sdgNumber}`, value: count }));

  // Top sustainability mechanisms
  const mechCounts = new Map<string, number>();
  for (const s of summaries) {
    for (const m of s.override?.sustainabilityMechanisms ?? []) {
      if (m.checked) mechCounts.set(m.mechanism, (mechCounts.get(m.mechanism) ?? 0) + 1);
    }
  }
  const topMechanisms = [...mechCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));

  // Top risks reported, by category
  const riskCounts = new Map<string, number>();
  for (const s of summaries) {
    for (const r of s.override?.risks ?? []) {
      riskCounts.set(r.riskType, (riskCounts.get(r.riskType) ?? 0) + 1);
    }
  }
  const topRisks = [...riskCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));

  // Grantee-tier breakdown (checklist §6) — computed from each org's real cumulative grant received, same tierForGrant() the form itself uses.
  const tierCounts: Record<GranteeTier, number> = { A: 0, B: 0, C: 0 };
  for (const s of summaries) tierCounts[tierForGrant(s.org.grant.cumulativeReceived)]++;
  const tierBreakdown = (["A", "B", "C"] as GranteeTier[])
    .map((tier) => ({ label: `Tier ${tier}`, value: tierCounts[tier], color: tier === "A" ? STATUS.muted : tier === "B" ? STATUS.warning : STATUS.good }))
    .filter((d) => d.value > 0);

  // Geographic coverage (checklist §6) — organisations operating in each state, for the India map.
  const stateCounts = new Map<string, number>();
  for (const s of summaries) {
    for (const state of s.org.states) stateCounts.set(state, (stateCounts.get(state) ?? 0) + 1);
  }
  const geographicCoverage = [...stateCounts.entries()].map(([state, count]) => ({ state, count }));

  return {
    submissionStatus,
    organisationStatus,
    programmesByTheme,
    financialOverview,
    outputAchievementByTheme,
    outcomeAchievementByTheme,
    sdgBreakdown,
    topMechanisms,
    topRisks,
    tierBreakdown,
    geographicCoverage,
  };
}

/** Chart-ready data for a single organisation's detail page, from its real submission. */
export function getOrgChartData(summary: RealOrgSummary) {
  const override = summary.override;
  if (!override) return null;

  const financialOverview = override.financialLines.map((f) => ({ category: f.category, budgeted: f.budgeted, actual: f.actual }));

  const impactByLevel = (["Community", "District", "State/National", "Policy"] as const).map((level) => ({
    level,
    observed: override.impactStatements.filter((i) => i.level === level && i.kind === "Observed").length,
    anticipated: override.impactStatements.filter((i) => i.level === level && i.kind === "Anticipated").length,
  }));

  const sdgBreakdown = override.sdgAlignments.map((s) => ({ label: `SDG ${s.sdgNumber}`, value: 1, color: CATEGORICAL_SEQUENCE[s.sdgNumber % CATEGORICAL_SEQUENCE.length] }));

  return { financialOverview, impactByLevel, sdgBreakdown };
}
