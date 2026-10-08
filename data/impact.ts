import type { ImpactLevel, ImpactStatement } from "@/types";

/**
 * Individual impact statements. Per-org Observed/Anticipated counts here
 * are constructed to sum exactly to each organisation's
 * `impactStatements` totals in data/organisations.ts (which already
 * reconcile to the Portfolio Overview screenshot's 28 total / 12 observed /
 * 16 emerging). The `level` distribution is an authored, decreasing
 * Community -> Policy pattern, not a pixel-exact read of the source chart.
 */
export const impactStatements: ImpactStatement[] = [
  // Wildlife Conservation Trust — matches the Partner Portal reference screenshot (8 total: 5 observed / 3 emerging)
  { id: "imp-1", organisationId: "org-1", kind: "Observed", level: "Community", stakeholderType: "Forest-fringe households", beneficiaryCount: 1200, statement: "Households in restored buffer zones report measurably reduced crop loss from wildlife incursions." },
  { id: "imp-2", organisationId: "org-1", kind: "Observed", level: "Community", stakeholderType: "Herder households", beneficiaryCount: 640, statement: "Rotational grazing has become the default practice among participating herder households." },
  { id: "imp-3", organisationId: "org-1", kind: "Observed", level: "Community", stakeholderType: "Village residents", beneficiaryCount: 3400, statement: "Village-level wildlife-sighting reporting has become routine and community-led." },
  { id: "imp-4", organisationId: "org-1", kind: "Anticipated", level: "Community", stakeholderType: "Local communities", beneficiaryCount: 1200, statement: "Continued habitat recovery is expected to restore a self-sustaining native seed bank within 3 years." },
  { id: "imp-5", organisationId: "org-1", kind: "Observed", level: "District", stakeholderType: "Forest department", beneficiaryCount: 0, statement: "District forest division has adopted the project's conflict-response protocol as standard practice." },
  { id: "imp-6", organisationId: "org-1", kind: "Anticipated", level: "District", stakeholderType: "Forest department", beneficiaryCount: 0, statement: "District-level corridor mapping is expected to inform the next forest working-plan revision." },
  { id: "imp-7", organisationId: "org-1", kind: "Observed", level: "State/National", stakeholderType: "State wildlife board", beneficiaryCount: 0, statement: "Project monitoring data was cited in the state wildlife board's annual conflict-mitigation review." },
  { id: "imp-8", organisationId: "org-1", kind: "Anticipated", level: "State/National", stakeholderType: "State wildlife board", beneficiaryCount: 0, statement: "Scaling the conflict-mitigation model to two adjoining districts is under state-level discussion." },

  // Himalayan Biodiversity Network (1 observed / 1 emerging)
  { id: "imp-9", organisationId: "org-2", kind: "Observed", level: "Community", stakeholderType: "Grazing communities", beneficiaryCount: 2100, statement: "Grazing-excluded plots show early signs of self-sustaining vegetation recovery." },
  { id: "imp-10", organisationId: "org-2", kind: "Anticipated", level: "District", stakeholderType: "Forest department", beneficiaryCount: 0, statement: "Corridor monitoring data is expected to support a district-level snow leopard protection notification." },

  // Coastal Commons Collective (1 observed / 2 emerging)
  { id: "imp-11", organisationId: "org-3", kind: "Observed", level: "Community", stakeholderType: "Fisher communities", beneficiaryCount: 920, statement: "Restored mangrove stands are visibly reducing shoreline erosion reported by fisher households." },
  { id: "imp-12", organisationId: "org-3", kind: "Anticipated", level: "Community", stakeholderType: "Coastal villages", beneficiaryCount: 1600, statement: "Nesting-site protection is expected to produce a measurable rise in hatchling survival next season." },
  { id: "imp-13", organisationId: "org-3", kind: "Anticipated", level: "District", stakeholderType: "Fisheries department", beneficiaryCount: 0, statement: "Co-management groups are in early talks with the district fisheries office on formal recognition." },

  // Grassroot Livelihoods Collective (2 observed / 2 emerging)
  { id: "imp-14", organisationId: "org-4", kind: "Observed", level: "Community", stakeholderType: "Rural women", beneficiaryCount: 2800, statement: "Women's collective members report greater say in household financial decisions." },
  { id: "imp-15", organisationId: "org-4", kind: "Anticipated", level: "Community", stakeholderType: "Forest-dependent households", beneficiaryCount: 4100, statement: "NTFP value-chain linkages are expected to lift average household income by season's end." },
  { id: "imp-16", organisationId: "org-4", kind: "Observed", level: "District", stakeholderType: "District rural livelihoods mission", beneficiaryCount: 0, statement: "District rural livelihoods mission has referenced the collective's model in two block-level trainings." },
  { id: "imp-17", organisationId: "org-4", kind: "Anticipated", level: "District", stakeholderType: "District rural livelihoods mission", beneficiaryCount: 0, statement: "Formal convergence with the state rural livelihoods mission is under discussion." },

  // Deccan Farmers' Alliance (1 observed / 1 emerging)
  { id: "imp-18", organisationId: "org-5", kind: "Observed", level: "Community", stakeholderType: "Smallholder farmers", beneficiaryCount: 2200, statement: "Early-adopting farmers report more stable yields through the last two dry spells." },
  { id: "imp-19", organisationId: "org-5", kind: "Anticipated", level: "District", stakeholderType: "Agriculture department", beneficiaryCount: 0, statement: "FPO performance data is expected to support a district input-subsidy convergence proposal." },

  // Saksham Shiksha Foundation (1 observed / 2 emerging)
  { id: "imp-20", organisationId: "org-6", kind: "Observed", level: "Community", stakeholderType: "Out-of-school children", beneficiaryCount: 3200, statement: "Bridge-class graduates are mainstreaming into age-appropriate grades at a visibly higher rate." },
  { id: "imp-21", organisationId: "org-6", kind: "Anticipated", level: "Community", stakeholderType: "Parents' committees", beneficiaryCount: 1400, statement: "Parent-committee engagement is expected to sustain retention gains beyond the grant period." },
  { id: "imp-22", organisationId: "org-6", kind: "Anticipated", level: "District", stakeholderType: "District education office", beneficiaryCount: 0, statement: "The bridge-class curriculum is under review for district-wide adoption." },

  // Vidya Setu Trust (1 observed / 1 emerging)
  { id: "imp-23", organisationId: "org-7", kind: "Observed", level: "Community", stakeholderType: "Government school teachers", beneficiaryCount: 410, statement: "Teachers report sustained use of digital learning tools beyond the training period." },
  { id: "imp-24", organisationId: "org-7", kind: "Anticipated", level: "District", stakeholderType: "District education office", beneficiaryCount: 0, statement: "Infrastructure outcomes are informing a district school-renovation budget request." },

  // River Basin Research Initiative (0 observed / 4 emerging)
  { id: "imp-25", organisationId: "org-8", kind: "Anticipated", level: "District", stakeholderType: "Downstream communities", beneficiaryCount: 1100, statement: "Monitoring data is expected to inform the district's next flood-preparedness plan." },
  { id: "imp-26", organisationId: "org-8", kind: "Anticipated", level: "District", stakeholderType: "Downstream communities", beneficiaryCount: 1100, statement: "Water-quality trends are being shared with two downstream panchayats for early warning use." },
  { id: "imp-27", organisationId: "org-8", kind: "Anticipated", level: "State/National", stakeholderType: "State water resources department", beneficiaryCount: 0, statement: "Policy briefs are under review by the state water resources department." },
  { id: "imp-28", organisationId: "org-8", kind: "Anticipated", level: "Policy", stakeholderType: "Government agencies", beneficiaryCount: 0, statement: "Research findings are cited in a draft interstate river-basin coordination framework." },
];

export function getImpactByOrg(organisationId: string): ImpactStatement[] {
  return impactStatements.filter((i) => i.organisationId === organisationId);
}

export function impactByLevel(rows: ImpactStatement[]): { level: ImpactLevel; observed: number; anticipated: number }[] {
  const levels: ImpactLevel[] = ["Community", "District", "State/National", "Policy"];
  return levels.map((level) => ({
    level,
    observed: rows.filter((r) => r.level === level && r.kind === "Observed").length,
    anticipated: rows.filter((r) => r.level === level && r.kind === "Anticipated").length,
  }));
}
