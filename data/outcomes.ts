import { OUTCOME_CATEGORIES, type OutcomeCategory, type OutcomeIndicator } from "@/types";

/**
 * Per-organisation outcome indicator rows (drives each org portal's
 * "Outcomes by Category" bar and the per-indicator evidence table).
 * Wildlife Conservation Trust's 5 rows are scaled to a target of 100 so the
 * actual value reads directly as the achievement % shown on the reference
 * screenshot (Income 70, Knowledge & Skills 85, Practices 78,
 * Behaviour/Attitudes 82, Ecological Change 60).
 */
export const outcomeIndicators: OutcomeIndicator[] = [
  // Wildlife Conservation Trust — matches the Partner Portal reference screenshot exactly
  { id: "oc-1", organisationId: "org-1", programmeId: "prog-1", category: "Income", outcomeObserved: "Forest-adjacent households report diversified income from habitat-based livelihoods", stakeholderType: "Local communities", beneficiaryCount: 1200, target: 100, actual: 70, evidence: "Household income survey, FY25-26" },
  { id: "oc-2", organisationId: "org-1", programmeId: "prog-1", category: "Knowledge & Skills", outcomeObserved: "Villagers demonstrate improved identification of native vs. invasive species", stakeholderType: "Village residents", beneficiaryCount: 3400, target: 100, actual: 85, evidence: "Pre/post training assessment" },
  { id: "oc-3", organisationId: "org-1", programmeId: "prog-1", category: "Practices", outcomeObserved: "Adoption of buffer-zone grazing rotation among herder households", stakeholderType: "Herder households", beneficiaryCount: 640, target: 100, actual: 78, evidence: "Field monitoring records" },
  { id: "oc-4", organisationId: "org-1", programmeId: "prog-2", category: "Behaviour/Attitudes", outcomeObserved: "Reduced retaliatory killing incidents following conflict-mitigation training", stakeholderType: "Farming households", beneficiaryCount: 2100, target: 100, actual: 82, evidence: "Forest department incident log" },
  { id: "oc-5", organisationId: "org-1", programmeId: "prog-1", category: "Ecological Change", outcomeObserved: "Canopy cover recovery in restored habitat plots", stakeholderType: "N/A", beneficiaryCount: 0, target: 100, actual: 60, evidence: "Remote-sensing canopy analysis" },

  // Himalayan Biodiversity Network
  { id: "oc-6", organisationId: "org-2", programmeId: "prog-3", category: "Ecological Change", outcomeObserved: "Alpine meadow vegetation recovery in grazing-excluded plots", stakeholderType: "N/A", beneficiaryCount: 0, target: 100, actual: 58, evidence: "Vegetation transect survey" },
  { id: "oc-7", organisationId: "org-2", programmeId: "prog-6", category: "Practices", outcomeObserved: "Patrol teams adopting coordinated reporting protocols", stakeholderType: "Village youth", beneficiaryCount: 180, target: 100, actual: 66, evidence: "Patrol log review" },

  // Coastal Commons Collective
  { id: "oc-8", organisationId: "org-3", programmeId: "prog-8", category: "Ecological Change", outcomeObserved: "Mangrove stand density increase in restored plots", stakeholderType: "N/A", beneficiaryCount: 0, target: 100, actual: 64, evidence: "Plot density survey" },
  { id: "oc-9", organisationId: "org-3", programmeId: "prog-10", category: "Income", outcomeObserved: "Fisher households report stabilised catch-based income", stakeholderType: "Fisherfolk", beneficiaryCount: 920, target: 100, actual: 69, evidence: "Catch & income log" },

  // Grassroot Livelihoods Collective
  { id: "oc-10", organisationId: "org-4", programmeId: "prog-11", category: "Income", outcomeObserved: "Women's collective members report increased monthly earnings", stakeholderType: "Rural women", beneficiaryCount: 2800, target: 100, actual: 72, evidence: "Collective earnings register" },
  { id: "oc-11", organisationId: "org-4", programmeId: "prog-12", category: "Knowledge & Skills", outcomeObserved: "Producers demonstrate improved NTFP grading and pricing knowledge", stakeholderType: "Forest-dependent households", beneficiaryCount: 4100, target: 100, actual: 61, evidence: "Skills assessment" },

  // Deccan Farmers' Alliance
  { id: "oc-12", organisationId: "org-5", programmeId: "prog-15", category: "Practices", outcomeObserved: "Farmers adopting drought-resilient sowing practices season-on-season", stakeholderType: "Smallholder farmers", beneficiaryCount: 2200, target: 100, actual: 55, evidence: "Field adoption survey" },

  // Saksham Shiksha Foundation
  { id: "oc-13", organisationId: "org-6", programmeId: "prog-17", category: "Knowledge & Skills", outcomeObserved: "Bridge-class children reaching grade-level literacy benchmarks", stakeholderType: "Out-of-school children", beneficiaryCount: 3200, target: 100, actual: 76, evidence: "Learning assessment, ASER-aligned" },

  // Vidya Setu Trust
  { id: "oc-14", organisationId: "org-7", programmeId: "prog-20", category: "Practices", outcomeObserved: "Teachers integrating digital tools into regular lesson plans", stakeholderType: "Government school teachers", beneficiaryCount: 410, target: 100, actual: 70, evidence: "Classroom observation" },

  // River Basin Research Initiative
  { id: "oc-15", organisationId: "org-8", programmeId: "prog-23", category: "Knowledge & Skills", outcomeObserved: "Policy briefs cited in state water-resource planning discussions", stakeholderType: "Government agencies", beneficiaryCount: 0, target: 100, actual: 50, evidence: "Citation tracking" },
];

export function getOutcomesByOrg(organisationId: string): OutcomeIndicator[] {
  return outcomeIndicators.filter((o) => o.organisationId === organisationId);
}

export function outcomesByCategory(organisationId: string): { category: OutcomeCategory; achievedPct: number }[] {
  return OUTCOME_CATEGORIES.map((category) => {
    const row = outcomeIndicators.find((o) => o.organisationId === organisationId && o.category === category);
    return { category, achievedPct: row ? Math.round((row.actual / row.target) * 100) : 0 };
  });
}

/**
 * Portfolio-wide outcome-indicator count by category. An independently
 * authored aggregate (not derived by summing per-org rows above) — it
 * represents how many distinct outcome indicators are in active use across
 * the whole portfolio's Metric Menu, a different count than any single
 * org's own indicator rows. Matches the Portfolio Overview reference
 * screenshot exactly (46 total: 28/24/20/16/12%).
 */
export const PORTFOLIO_OUTCOME_CATEGORY_BREAKDOWN: { category: OutcomeCategory; count: number }[] = [
  { category: "Income", count: 13 },
  { category: "Knowledge & Skills", count: 11 },
  { category: "Practices", count: 9 },
  { category: "Behaviour/Attitudes", count: 7 },
  { category: "Ecological Change", count: 6 },
];
