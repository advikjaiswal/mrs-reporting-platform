import type { Risk } from "@/types";

export const risks: Risk[] = [
  // Wildlife Conservation Trust
  { id: "risk-1", organisationId: "org-1", riskType: "Financial", riskFaced: "Funding uncertainty beyond the current grant cycle", mitigation: "Diversifying toward eco-tourism cost-recovery and a second donor conversation in progress", effect: "Could slow corridor expansion into Tamil Nadu if unresolved", likelihood: "Medium", status: "Active" },
  { id: "risk-2", organisationId: "org-1", riskType: "Operational", riskFaced: "Human-wildlife conflict incidents during peak crop season", mitigation: "Rapid-response team and early-warning network expanded to 3 additional villages", effect: "Directly affects community buy-in for conservation activities", likelihood: "High", status: "Active" },
  { id: "risk-3", organisationId: "org-1", riskType: "Regulatory", riskFaced: "Pending forest-use policy revision at state level", mitigation: "Maintaining active liaison with state forest department", effect: "Could affect buffer-zone access permissions", likelihood: "Low", status: "Emerging" },

  { id: "risk-4", organisationId: "org-2", riskType: "Ecological", riskFaced: "Accelerating glacial melt affecting watershed timelines", mitigation: "Adaptive monitoring protocol revised quarterly", effect: "May shift restoration targets for higher-altitude plots", likelihood: "Medium", status: "Active" },
  { id: "risk-5", organisationId: "org-3", riskType: "Operational", riskFaced: "Cyclone-season disruption to mangrove planting schedule", mitigation: "Planting windows shifted outside peak cyclone months", effect: "Minor delay to annual planting target", likelihood: "Medium", status: "Resolved" },
  { id: "risk-6", organisationId: "org-4", riskType: "Financial", riskFaced: "Market price volatility for NTFP produce", mitigation: "Forward-contracting pilot with two buyers", effect: "Affects collective income stability", likelihood: "Medium", status: "Active" },
  { id: "risk-7", organisationId: "org-5", riskType: "Ecological", riskFaced: "Below-average monsoon reducing demonstration plot yields", mitigation: "Supplementary drip-irrigation support for lead farmers", effect: "Could understate adoption outcomes this cycle", likelihood: "High", status: "Active" },
  { id: "risk-8", organisationId: "org-6", riskType: "Operational", riskFaced: "Teacher attrition in remote bridge-class locations", mitigation: "Local para-teacher recruitment and faster onboarding", effect: "Risk to continuity of learning outcomes", likelihood: "Medium", status: "Active" },
  { id: "risk-9", organisationId: "org-7", riskType: "Financial", riskFaced: "Device maintenance costs exceeding school budgets", mitigation: "Negotiated extended-warranty terms with supplier", effect: "Could reduce long-term usability of digital kits", likelihood: "Low", status: "Resolved" },
  { id: "risk-10", organisationId: "org-8", riskType: "Regulatory", riskFaced: "Interstate data-sharing approvals pending", mitigation: "Formal MoU drafted with both state water departments", effect: "Delays joint monitoring station rollout", likelihood: "Medium", status: "Emerging" },
];

export function getRisksByOrg(organisationId: string): Risk[] {
  return risks.filter((r) => r.organisationId === organisationId);
}

/**
 * "Top risks reported" display counts — authored directly to match the
 * Partner Portal reference screenshot (Funding uncertainty 4, Human-wildlife
 * conflict 3, Policy/regulatory 2, Climate/ecological risk 2, Implementation
 * delays 1), the same pattern used for sustainability mechanisms.
 */
export const WCT_TOP_RISKS: { risk: string; count: number }[] = [
  { risk: "Funding uncertainty", count: 4 },
  { risk: "Human-wildlife conflict", count: 3 },
  { risk: "Policy / regulatory", count: 2 },
  { risk: "Climate / ecological risk", count: 2 },
  { risk: "Implementation delays", count: 1 },
];
