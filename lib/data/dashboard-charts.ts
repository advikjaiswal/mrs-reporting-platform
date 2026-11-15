import type { RealOrgSummary } from "./organisations";
import { tierForGrant, type GranteeTier } from "./tier";
import { projectCountsFromAnswers } from "./project-counts";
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
  // Submission status donut
  const submissionStatus = [
    { label: "Submitted", value: summaries.filter((s) => s.org.submissionStatus === "Submitted").length, color: STATUS.good },
    { label: "In Progress", value: summaries.filter((s) => s.org.submissionStatus === "In Progress").length, color: STATUS.warning },
    { label: "Not Started", value: summaries.filter((s) => s.org.submissionStatus === "Not Started").length, color: STATUS.muted },
  ].filter((d) => d.value > 0);

  // /review finding (deep-dive pass) — both charts below used to read the orphaned
  // `Programme` table directly (prisma.programme.findMany), which CLAUDE.md's own "Known
  // limitations" section says nothing reads anymore — false for this file specifically.
  // Nothing in the real submission flow ever writes a Programme row (only prisma/seed.ts
  // and the backup cron touch it), so for any organisation created or reporting after the
  // initial seed, these two charts silently rendered empty forever — the exact same
  // staleness bug the Overview/Portfolio KPI tiles were already fixed for (switched to
  // Submission.answers.a3.projects via lib/data/project-counts.ts), just never propagated
  // to these two chart computations in this same file. Fixed the same way.
  const projectCountsByOrg = summaries.map((s) => ({ org: s.org, counts: projectCountsFromAnswers(s.submission?.answers) }));

  // Organisation status donut — an org counts as Completed only once every one of its real
  // projects is Completed (an org with zero projects counted as "Ongoing" before too).
  const orgStatusCounts = { ongoing: 0, completed: 0 };
  for (const { counts } of projectCountsByOrg) {
    if (counts.total > 0 && counts.completed === counts.total) orgStatusCounts.completed++;
    else orgStatusCounts.ongoing++;
  }
  const organisationStatus = [
    { label: "Ongoing", value: orgStatusCounts.ongoing, color: STATUS.good },
    { label: "Completed", value: orgStatusCounts.completed, color: CATEGORICAL_SEQUENCE[0] },
  ].filter((d) => d.value > 0);

  // Programmes by thematic area (ranked bar) — a project row has no theme of its own (only
  // the org does, and an org can carry more than one), so each org's real project total is
  // attributed to every theme it's tagged with — same multi-theme convention this file's
  // achievementByTheme() below already uses (an org counted once per theme it belongs to).
  const byTheme = new Map<ThematicArea, number>();
  for (const { org, counts } of projectCountsByOrg) {
    if (counts.total === 0) continue;
    for (const theme of org.thematicAreas) byTheme.set(theme, (byTheme.get(theme) ?? 0) + counts.total);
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

  // An org can add multiple Section 14 rows against the same SDG number (e.g. two different
  // contributions/targets both tagged SDG 3) — one bar per raw row previously produced
  // several identically-labeled "SDG 3" bars each stuck at value 1 instead of one bar at the
  // real count, same bug class as the portfolio-wide tally above already guards against.
  const orgSdgCounts = new Map<number, number>();
  for (const s of override.sdgAlignments) orgSdgCounts.set(s.sdgNumber, (orgSdgCounts.get(s.sdgNumber) ?? 0) + 1);
  const sdgBreakdown = [...orgSdgCounts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([sdgNumber, value]) => ({ label: `SDG ${sdgNumber}`, value, color: CATEGORICAL_SEQUENCE[sdgNumber % CATEGORICAL_SEQUENCE.length] }));

  return { financialOverview, impactByLevel, sdgBreakdown };
}
