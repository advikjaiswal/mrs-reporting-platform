import type { Dataset } from "./dataset-types";
import type { ThematicArea, ImpactLevel, OutcomeCategory } from "@/types";
import { THEMATIC_AREAS } from "@/types";
import { WCT_TOP_MECHANISMS, WCT_TOP_RISKS, PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN, PORTFOLIO_TOP_MECHANISMS, PORTFOLIO_SDG_BREAKDOWN } from "@/data/selectors";
import { SUSTAINABILITY_MECHANISMS } from "@/types";

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

// ============================================================
// Portfolio-level (used by the live Portfolio Overview page)
// ============================================================

export function livePortfolioKpis(ds: Dataset) {
  const { organisations, programmes } = ds;
  const totalProgrammes = programmes.length;
  const ongoingProgrammes = programmes.filter((p) => p.status === "Ongoing" || p.status === "Extended").length;
  const completedProgrammes = programmes.filter((p) => p.status === "Completed").length;
  const totalGrantReceived = organisations.reduce((s, o) => s + o.grant.cumulativeReceived, 0);
  const totalExpenditure = organisations.reduce((s, o) => s + o.grant.cumulativeExpenditure, 0);
  const totalDirect = organisations.reduce((s, o) => s + o.beneficiaries.direct, 0);
  const totalIndirect = organisations.reduce((s, o) => s + o.beneficiaries.indirect, 0);
  const totalObserved = organisations.reduce((s, o) => s + o.impactStatements.observed, 0);
  const totalEmerging = organisations.reduce((s, o) => s + o.impactStatements.emerging, 0);

  return {
    totalOrganisations: organisations.length,
    totalProgrammes,
    ongoingProgrammes,
    completedProgrammes,
    totalGrantReceived,
    totalExpenditure,
    expenditurePctOfGrant: totalGrantReceived > 0 ? Math.round((totalExpenditure / totalGrantReceived) * 100) : 0,
    totalBeneficiaries: totalDirect + totalIndirect,
    directBeneficiaries: totalDirect,
    indirectBeneficiaries: totalIndirect,
    overallOutputAchievement: average(organisations.map((o) => o.achievement.outputPct)),
    overallOutcomeAchievement: average(organisations.map((o) => o.achievement.outcomePct)),
    totalImpactStatements: totalObserved + totalEmerging,
    observedImpactStatements: totalObserved,
    emergingImpactStatements: totalEmerging,
  };
}

export function liveSubmissionStatusBreakdown(ds: Dataset) {
  const { organisations } = ds;
  return {
    submitted: organisations.filter((o) => o.submissionStatus === "Submitted").length,
    inProgress: organisations.filter((o) => o.submissionStatus === "In Progress").length,
    notStarted: organisations.filter((o) => o.submissionStatus === "Not Started").length,
    total: organisations.length,
  };
}

export function liveOrganisationStatusBreakdown(ds: Dataset) {
  const { organisations } = ds;
  return {
    ongoing: organisations.filter((o) => o.orgStatus === "Ongoing").length,
    completed: organisations.filter((o) => o.orgStatus === "Completed").length,
    total: organisations.length,
  };
}

export function liveProgrammesByThematicArea(ds: Dataset): { theme: ThematicArea; count: number }[] {
  return THEMATIC_AREAS.map((theme) => ({ theme, count: ds.programmes.filter((p) => p.thematicArea === theme).length })).filter((r) => r.count > 0);
}

export function liveProgrammeCountByState(ds: Dataset): { state: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of ds.programmes) for (const loc of p.location) counts.set(loc.state, (counts.get(loc.state) ?? 0) + 1);
  return [...counts.entries()].map(([state, count]) => ({ state, count }));
}

export function livePortfolioFinancials(ds: Dataset) {
  const categories = [...new Set(ds.financialLines.map((f) => f.category))];
  return categories.map((category) => {
    const rows = ds.financialLines.filter((f) => f.category === category);
    return { category, budgeted: rows.reduce((s, r) => s + r.budgeted, 0), actual: rows.reduce((s, r) => s + r.actual, 0) };
  });
}

export function liveOutputAchievementByTheme(ds: Dataset): { theme: ThematicArea; target: number; achieved: number }[] {
  return THEMATIC_AREAS.map((theme) => {
    const programmeIds = new Set(ds.programmes.filter((p) => p.thematicArea === theme).map((p) => p.id));
    const orgIds = new Set(ds.programmes.filter((p) => p.thematicArea === theme).map((p) => p.organisationId));
    const rows = ds.outputIndicators.filter((o) => programmeIds.has(o.programmeId) || orgIds.has(o.organisationId));
    if (rows.length === 0) return { theme, target: 0, achieved: 0 };
    return { theme, target: 100, achieved: average(rows.map((r) => (r.annualTarget > 0 ? Math.round((r.annualActual / r.annualTarget) * 100) : 0))) };
  }).filter((r) => r.target > 0);
}

export function liveOutcomeAchievementByTheme(ds: Dataset): { theme: ThematicArea; target: number; achieved: number }[] {
  return THEMATIC_AREAS.map((theme) => {
    const programmeIds = new Set(ds.programmes.filter((p) => p.thematicArea === theme).map((p) => p.id));
    const orgIds = new Set(ds.programmes.filter((p) => p.thematicArea === theme).map((p) => p.organisationId));
    const rows = ds.outcomeIndicators.filter((o) => programmeIds.has(o.programmeId) || orgIds.has(o.organisationId));
    if (rows.length === 0) return { theme, target: 0, achieved: 0 };
    return { theme, target: 100, achieved: average(rows.map((r) => (r.target > 0 ? Math.round((r.actual / r.target) * 100) : 0))) };
  }).filter((r) => r.target > 0);
}

export function liveImpactByLevel(ds: Dataset, organisationId?: string) {
  const rows = organisationId ? ds.impactStatements.filter((i) => i.organisationId === organisationId) : ds.impactStatements;
  const levels: ImpactLevel[] = ["Community", "District", "State/National", "Policy"];
  return levels.map((level) => ({
    level,
    observed: rows.filter((r) => r.level === level && r.kind === "Observed").length,
    anticipated: rows.filter((r) => r.level === level && r.kind === "Anticipated").length,
  }));
}

export function liveOutcomeCategoryBreakdown(ds: Dataset, hasAnyLiveData: boolean): { category: OutcomeCategory; count: number }[] {
  if (!hasAnyLiveData) return PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN;
  const categories: OutcomeCategory[] = ["Income", "Knowledge & Skills", "Practices", "Behaviour/Attitudes", "Ecological Change"];
  return categories.map((category) => ({ category, count: ds.outcomeIndicators.filter((o) => o.category === category).length })).filter((r) => r.count > 0);
}

export function liveTopMechanismsPortfolio(ds: Dataset, hasAnyLiveData: boolean) {
  if (!hasAnyLiveData) return PORTFOLIO_TOP_MECHANISMS;
  const counts = new Map<string, number>();
  for (const m of ds.sustainabilityMechanisms.filter((m) => m.checked)) counts.set(m.mechanism, (counts.get(m.mechanism) ?? 0) + 1);
  return [...counts.entries()].map(([mechanism, count]) => ({ mechanism, count })).sort((a, b) => b.count - a.count);
}

export function liveSdgBreakdownPortfolio(ds: Dataset, hasAnyLiveData: boolean) {
  if (!hasAnyLiveData) return PORTFOLIO_SDG_BREAKDOWN;
  const counts = new Map<number, number>();
  for (const s of ds.sdgAlignments) counts.set(s.sdgNumber, (counts.get(s.sdgNumber) ?? 0) + 1);
  return [...counts.entries()].map(([sdgNumber, count]) => ({ sdgNumber, count })).sort((a, b) => b.count - a.count);
}

export function liveOrganisationSummaryRows(ds: Dataset) {
  return ds.organisations.map((o) => ({
    slug: o.slug,
    name: o.name,
    thematicAreas: o.thematicAreas,
    programmeCount: o.programmeIds.length,
    grantReceivedCr: o.grant.cumulativeReceived / 1_00_00_000,
    expenditureCr: o.grant.cumulativeExpenditure / 1_00_00_000,
    direct: o.beneficiaries.direct,
    indirect: o.beneficiaries.indirect,
    outputPct: o.achievement.outputPct,
    outcomePct: o.achievement.outcomePct,
    observed: o.impactStatements.observed,
    emerging: o.impactStatements.emerging,
    submissionStatus: o.submissionStatus,
  }));
}

// ============================================================
// Org-level (used by the live Partner Portal)
// ============================================================

export function liveGetOrgBySlug(ds: Dataset, slug: string) {
  return ds.organisations.find((o) => o.slug === slug);
}

export function liveGetProgrammesByOrg(ds: Dataset, organisationId: string) {
  return ds.programmes.filter((p) => p.organisationId === organisationId);
}

export function liveGetOutputsByOrg(ds: Dataset, organisationId: string) {
  return ds.outputIndicators.filter((o) => o.organisationId === organisationId);
}

export function liveGetOutcomesByOrg(ds: Dataset, organisationId: string) {
  return ds.outcomeIndicators.filter((o) => o.organisationId === organisationId);
}

export function liveOutcomesByCategory(ds: Dataset, organisationId: string): { category: OutcomeCategory; achievedPct: number }[] {
  const categories: OutcomeCategory[] = ["Income", "Knowledge & Skills", "Practices", "Behaviour/Attitudes", "Ecological Change"];
  return categories.map((category) => {
    const row = ds.outcomeIndicators.find((o) => o.organisationId === organisationId && o.category === category);
    return { category, achievedPct: row && row.target > 0 ? Math.round((row.actual / row.target) * 100) : 0 };
  });
}

export function liveGetImpactByOrg(ds: Dataset, organisationId: string) {
  return ds.impactStatements.filter((i) => i.organisationId === organisationId);
}

export function liveGetSdgByOrg(ds: Dataset, organisationId: string) {
  return ds.sdgAlignments.filter((s) => s.organisationId === organisationId);
}

export function liveSdgBreakdown(ds: Dataset, organisationId: string) {
  const rows = liveGetSdgByOrg(ds, organisationId);
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(r.sdgNumber, (counts.get(r.sdgNumber) ?? 0) + 1);
  return [...counts.entries()].map(([sdgNumber, count]) => ({ sdgNumber, count })).sort((a, b) => b.count - a.count);
}

export function liveGetDocumentsByOrg(ds: Dataset, organisationId: string) {
  return ds.documents.filter((d) => d.organisationId === organisationId);
}

export function liveAllMechanismsFor(ds: Dataset, organisationId: string) {
  const existing = ds.sustainabilityMechanisms.filter((m) => m.organisationId === organisationId);
  return SUSTAINABILITY_MECHANISMS.map(
    (mechanism) => existing.find((e) => e.mechanism === mechanism) ?? { id: `${organisationId}-${mechanism}`, organisationId, mechanism, checked: false }
  );
}

export function liveGetRisksByOrg(ds: Dataset, organisationId: string) {
  return ds.risks.filter((r) => r.organisationId === organisationId);
}

export function liveOrgFinancialSummary(ds: Dataset, organisationId: string) {
  return ds.financialLines.filter((f) => f.organisationId === organisationId).map((l) => ({ category: l.category, budgeted: l.budgeted, actual: l.actual }));
}

export function liveTopMechanismsForOrg(ds: Dataset, organisationId: string, orgSlug: string, isLive: boolean) {
  if (!isLive) return orgSlug === "wildlife-conservation-trust" ? WCT_TOP_MECHANISMS : liveAllMechanismsFor(ds, organisationId).filter((m) => m.checked).map((m) => ({ mechanism: m.mechanism, count: 1 }));
  return ds.sustainabilityMechanisms.filter((m) => m.organisationId === organisationId && m.checked).map((m) => ({ mechanism: m.mechanism, count: 1 }));
}

export function liveTopRisksForOrg(ds: Dataset, organisationId: string, orgSlug: string, isLive: boolean) {
  if (!isLive) return orgSlug === "wildlife-conservation-trust" ? WCT_TOP_RISKS : [];
  return liveGetRisksByOrg(ds, organisationId).map((r) => ({ risk: r.riskFaced, count: 1 }));
}
