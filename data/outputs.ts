import type { OutputIndicator } from "@/types";

/**
 * "Top" output indicator rows per organisation — a representative sample,
 * not an exhaustive enumeration of each org's outputRollup.totalTargets
 * (e.g. Wildlife Conservation Trust's 120 targets span far more rows than
 * the 4 shown here, matching how the reference screenshot itself only
 * surfaces a "Top Output Indicators" table, not every indicator).
 */
export const outputIndicators: OutputIndicator[] = [
  // Wildlife Conservation Trust — matches the Partner Portal reference screenshot exactly
  { id: "out-1", organisationId: "org-1", programmeId: "prog-1", indicator: "Native trees planted", stakeholderType: "Local communities", beneficiaryCount: 1200, annualTarget: 50000, annualActual: 42300 },
  { id: "out-2", organisationId: "org-1", programmeId: "prog-1", indicator: "Awareness sessions conducted", stakeholderType: "Village residents", beneficiaryCount: 3400, annualTarget: 120, annualActual: 110 },
  { id: "out-3", organisationId: "org-1", programmeId: "prog-1", indicator: "Villages engaged", stakeholderType: "Forest-fringe villages", beneficiaryCount: 8320, annualTarget: 25, annualActual: 20 },
  { id: "out-4", organisationId: "org-1", programmeId: "prog-2", indicator: "Camera traps deployed", stakeholderType: "Forest department", beneficiaryCount: 0, annualTarget: 60, annualActual: 52 },

  // Himalayan Biodiversity Network
  { id: "out-5", organisationId: "org-2", programmeId: "prog-3", indicator: "Hectares of alpine meadow under protection", stakeholderType: "Grazing communities", beneficiaryCount: 2100, annualTarget: 1800, annualActual: 1260 },
  { id: "out-6", organisationId: "org-2", programmeId: "prog-4", indicator: "Corridor camera-trap stations installed", stakeholderType: "Forest department", beneficiaryCount: 0, annualTarget: 40, annualActual: 31 },
  { id: "out-7", organisationId: "org-2", programmeId: "prog-6", indicator: "Community patrol members trained", stakeholderType: "Village youth", beneficiaryCount: 180, annualTarget: 150, annualActual: 118 },

  // Coastal Commons Collective
  { id: "out-8", organisationId: "org-3", programmeId: "prog-8", indicator: "Mangrove saplings planted", stakeholderType: "Fisher communities", beneficiaryCount: 1600, annualTarget: 30000, annualActual: 23700 },
  { id: "out-9", organisationId: "org-3", programmeId: "prog-9", indicator: "Nesting sites under active monitoring", stakeholderType: "Coastal villages", beneficiaryCount: 540, annualTarget: 18, annualActual: 15 },
  { id: "out-10", organisationId: "org-3", programmeId: "prog-10", indicator: "Fisher co-management groups formed", stakeholderType: "Fisherfolk", beneficiaryCount: 920, annualTarget: 12, annualActual: 9 },

  // Grassroot Livelihoods Collective
  { id: "out-11", organisationId: "org-4", programmeId: "prog-11", indicator: "Women's collectives formed", stakeholderType: "Rural women", beneficiaryCount: 2800, annualTarget: 60, annualActual: 47 },
  { id: "out-12", organisationId: "org-4", programmeId: "prog-12", indicator: "Households linked to NTFP value chains", stakeholderType: "Forest-dependent households", beneficiaryCount: 4100, annualTarget: 1500, annualActual: 1180 },
  { id: "out-13", organisationId: "org-4", programmeId: "prog-14", indicator: "Youth completing skill training", stakeholderType: "Rural youth", beneficiaryCount: 650, annualTarget: 500, annualActual: 410 },

  // Deccan Farmers' Alliance
  { id: "out-14", organisationId: "org-5", programmeId: "prog-15", indicator: "Farmers adopting drought-resilient varieties", stakeholderType: "Smallholder farmers", beneficiaryCount: 2200, annualTarget: 2000, annualActual: 1340 },
  { id: "out-15", organisationId: "org-5", programmeId: "prog-16", indicator: "FPOs registered and operational", stakeholderType: "Farmer groups", beneficiaryCount: 1600, annualTarget: 8, annualActual: 5 },

  // Saksham Shiksha Foundation
  { id: "out-16", organisationId: "org-6", programmeId: "prog-17", indicator: "Children enrolled in bridge classes", stakeholderType: "Out-of-school children", beneficiaryCount: 3200, annualTarget: 3000, annualActual: 2520 },
  { id: "out-17", organisationId: "org-6", programmeId: "prog-19", indicator: "Teachers completing capacity-building cycle", stakeholderType: "Government school teachers", beneficiaryCount: 410, annualTarget: 350, annualActual: 298 },

  // Vidya Setu Trust
  { id: "out-18", organisationId: "org-7", programmeId: "prog-20", indicator: "Schools equipped with digital learning kits", stakeholderType: "Government schools", beneficiaryCount: 1800, annualTarget: 45, annualActual: 36 },
  { id: "out-19", organisationId: "org-7", programmeId: "prog-21", indicator: "Classrooms renovated", stakeholderType: "Students", beneficiaryCount: 2600, annualTarget: 30, annualActual: 24 },

  // River Basin Research Initiative
  { id: "out-20", organisationId: "org-8", programmeId: "prog-22", indicator: "River monitoring stations operational", stakeholderType: "Downstream communities", beneficiaryCount: 1100, annualTarget: 14, annualActual: 10 },
  { id: "out-21", organisationId: "org-8", programmeId: "prog-23", indicator: "Policy briefs published", stakeholderType: "Government agencies", beneficiaryCount: 0, annualTarget: 6, annualActual: 5 },
];

export function getOutputsByOrg(organisationId: string): OutputIndicator[] {
  return outputIndicators.filter((o) => o.organisationId === organisationId);
}
