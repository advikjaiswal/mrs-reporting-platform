import { organisations, getOrgBySlug } from "./organisations";
import { programmes, getProgrammesByOrg } from "./programmes";
import { getFinancialsByOrg, getPortfolioFinancials } from "./financials";
import { getOutputsByOrg, outputIndicators } from "./outputs";
import { getOutcomesByOrg, outcomeIndicators, outcomesByCategory, PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN } from "./outcomes";
import { getImpactByOrg, impactByLevel, impactStatements } from "./impact";
import { allMechanismsFor, PORTFOLIO_TOP_MECHANISMS, WCT_TOP_MECHANISMS } from "./sustainability";
import { getRisksByOrg, WCT_TOP_RISKS } from "./risks";
import { getSdgByOrg, sdgBreakdown, PORTFOLIO_SDG_BREAKDOWN } from "./sdg";
import { getDocumentsByOrg, documents } from "./documents";
import { sustainabilityMechanisms } from "./sustainability";
import { risks } from "./risks";
import { sdgAlignments } from "./sdg";
import type { ThematicArea, SubmissionStatus } from "@/types";
import { THEMATIC_AREAS } from "@/types";

export { getOrgBySlug, getProgrammesByOrg, getFinancialsByOrg, getOutputsByOrg, getOutcomesByOrg, getImpactByOrg, getRisksByOrg, getSdgByOrg, getDocumentsByOrg, allMechanismsFor, sdgBreakdown, outcomesByCategory };

function orgLookup(organisationId: string) {
  const org = organisations.find((o) => o.id === organisationId)!;
  return { orgName: org.name, orgSlug: org.slug };
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function getPortfolioKpis() {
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
    expenditurePctOfGrant: Math.round((totalExpenditure / totalGrantReceived) * 100),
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

export function submissionStatusBreakdown() {
  const submitted = organisations.filter((o) => o.submissionStatus === "Submitted").length;
  const inProgress = organisations.filter((o) => o.submissionStatus === "In Progress").length;
  const notStarted = organisations.filter((o) => o.submissionStatus === "Not Started").length;
  return { submitted, inProgress, notStarted, total: organisations.length };
}

export function organisationStatusBreakdown() {
  const ongoing = organisations.filter((o) => o.orgStatus === "Ongoing").length;
  const completed = organisations.filter((o) => o.orgStatus === "Completed").length;
  return { ongoing, completed, total: organisations.length };
}

export function programmesByThematicArea(): { theme: ThematicArea; count: number }[] {
  return THEMATIC_AREAS.map((theme) => ({
    theme,
    count: programmes.filter((p) => p.thematicArea === theme).length,
  })).filter((row) => row.count > 0);
}

/**
 * Output indicators within a theme use incompatible units (trees planted
 * vs. villages engaged vs. camera traps deployed) — summing their raw
 * target/actual values would let the largest-unit indicator swamp the
 * chart. Averaging each indicator's own achievement % instead normalizes
 * that away and is the metric an "achievement by theme" chart actually
 * means.
 */
export function outputAchievementByTheme(): { theme: ThematicArea; target: number; achieved: number }[] {
  return THEMATIC_AREAS.map((theme) => {
    const programmeIds = new Set(programmes.filter((p) => p.thematicArea === theme).map((p) => p.id));
    const rows = outputIndicators.filter((o) => programmeIds.has(o.programmeId));
    if (rows.length === 0) return { theme, target: 0, achieved: 0 };
    const avgPct = average(rows.map((r) => Math.round((r.annualActual / r.annualTarget) * 100)));
    return { theme, target: 100, achieved: avgPct };
  }).filter((row) => row.target > 0);
}

export function outcomeAchievementByTheme(): { theme: ThematicArea; target: number; achieved: number }[] {
  return THEMATIC_AREAS.map((theme) => {
    const programmeIds = new Set(programmes.filter((p) => p.thematicArea === theme).map((p) => p.id));
    const rows = outcomeIndicators.filter((o) => programmeIds.has(o.programmeId));
    if (rows.length === 0) return { theme, target: 0, achieved: 0 };
    const avgPct = average(rows.map((r) => Math.round((r.actual / r.target) * 100)));
    return { theme, target: 100, achieved: avgPct };
  }).filter((row) => row.target > 0);
}

export function programmeCountByState(): { state: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of programmes) {
    for (const loc of p.location) {
      counts.set(loc.state, (counts.get(loc.state) ?? 0) + 1);
    }
  }
  return [...counts.entries()].map(([state, count]) => ({ state, count }));
}

export function portfolioImpactByLevel() {
  return impactByLevel(impactStatements);
}

export function wctImpactByLevel(organisationId: string) {
  return impactByLevel(getImpactByOrg(organisationId));
}

export { getPortfolioFinancials, PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN, PORTFOLIO_TOP_MECHANISMS, PORTFOLIO_SDG_BREAKDOWN, WCT_TOP_MECHANISMS, WCT_TOP_RISKS };

export interface OrgSummaryRow {
  slug: string;
  name: string;
  thematicAreas: ThematicArea[];
  programmeCount: number;
  grantReceivedCr: number;
  expenditureCr: number;
  direct: number;
  indirect: number;
  outputPct: number;
  outcomePct: number;
  observed: number;
  emerging: number;
  submissionStatus: string;
}

export function organisationSummaryRows(): OrgSummaryRow[] {
  return organisations.map((o) => ({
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

export function orgFinancialSummary(organisationId: string) {
  const lines = getFinancialsByOrg(organisationId);
  return lines.map((l) => ({ category: l.category, budgeted: l.budgeted, actual: l.actual }));
}

// ============================================================
// Portfolio-wide joins — every org's rows in one table, with the
// organisation (and, where relevant, programme) name attached so a
// cross-org list reads clearly without a separate lookup per row.
// ============================================================

export interface JoinedProgramme {
  id: string;
  name: string;
  orgName: string;
  orgSlug: string;
  thematicArea: ThematicArea;
  location: { state: string; district: string }[];
  startYear: number;
  endYear?: number;
  status: "Ongoing" | "Completed" | "Extended";
}

export function allProgrammesJoined(): JoinedProgramme[] {
  return programmes.map((p) => ({ ...p, ...orgLookup(p.organisationId) }));
}

export function allOutputsJoined() {
  return outputIndicators.map((o) => {
    const prog = programmes.find((p) => p.id === o.programmeId);
    return { ...o, ...orgLookup(o.organisationId), programmeName: prog?.name ?? "—" };
  });
}

export function allOutcomesJoined() {
  return outcomeIndicators.map((o) => {
    const prog = programmes.find((p) => p.id === o.programmeId);
    return { ...o, ...orgLookup(o.organisationId), programmeName: prog?.name ?? "—" };
  });
}

export function allImpactJoined() {
  return impactStatements.map((i) => ({ ...i, ...orgLookup(i.organisationId) }));
}

export function allSustainabilityJoined() {
  return sustainabilityMechanisms.filter((m) => m.checked).map((m) => ({ ...m, ...orgLookup(m.organisationId) }));
}

export function allRisksJoined() {
  return risks.map((r) => ({ ...r, ...orgLookup(r.organisationId) }));
}

export function allSdgJoined() {
  return sdgAlignments.map((s) => ({ ...s, ...orgLookup(s.organisationId) }));
}

export function allDocumentsJoined() {
  return documents.map((d) => ({ ...d, ...orgLookup(d.organisationId) }));
}

// ============================================================
// Geographic rollup — derived from each programme's own location
// rows, so district counts are real (not approximated from the
// organisation-level flat district list).
// ============================================================

export interface StateBreakdownRow {
  state: string;
  orgCount: number;
  programmeCount: number;
  districtCount: number;
  beneficiaries: number;
}

export function stateBreakdown(): StateBreakdownRow[] {
  const states = new Set(programmes.flatMap((p) => p.location.map((l) => l.state)));
  return [...states]
    .map((state) => {
      const progsHere = programmes.filter((p) => p.location.some((l) => l.state === state));
      const orgIdsHere = new Set(progsHere.map((p) => p.organisationId));
      const districtsHere = new Set(progsHere.flatMap((p) => p.location.filter((l) => l.state === state).map((l) => l.district)));
      const beneficiaries = [...orgIdsHere].reduce((sum, id) => {
        const org = organisations.find((o) => o.id === id)!;
        return sum + org.beneficiaries.direct + org.beneficiaries.indirect;
      }, 0);
      return { state, orgCount: orgIdsHere.size, programmeCount: progsHere.length, districtCount: districtsHere.size, beneficiaries };
    })
    .sort((a, b) => b.programmeCount - a.programmeCount);
}

// ============================================================
// Compliance rollup — derived consistently from each org's existing
// submission status and grant size (same logic already used on each
// org's own MCA Compliance tab), not a separately hand-typed dataset.
// ============================================================

export interface ComplianceProfile {
  orgId: string;
  orgName: string;
  orgSlug: string;
  formStatus: SubmissionStatus;
  mcaFieldsComplete: boolean;
  requiredDocsUploaded: boolean;
  externalAuditStatus: "Yes" | "No" | "Not applicable";
  impactAssessmentStatus: "Yes" | "No" | "Not applicable";
}

export function complianceProfiles(): ComplianceProfile[] {
  return organisations.map((o) => {
    const belowThreshold = o.grant.cumulativeReceived < 1_00_00_000;
    return {
      orgId: o.id,
      orgName: o.name,
      orgSlug: o.slug,
      formStatus: o.submissionStatus,
      mcaFieldsComplete: o.submissionStatus === "Submitted",
      requiredDocsUploaded: getDocumentsByOrg(o.id).length > 0,
      externalAuditStatus: belowThreshold ? "Not applicable" : o.submissionStatus === "Submitted" ? "Yes" : "No",
      impactAssessmentStatus: belowThreshold ? "Not applicable" : o.submissionStatus === "Submitted" ? "Yes" : "No",
    };
  });
}
