export type SustainabilityMechanismName =
  | "Community-owned structures"
  | "Exit strategy"
  | "Capacity building"
  | "Institutional ownership transfer"
  | "Revenue / cost-recovery model"
  | "Policy change"
  | "Ecological self-sustainability"
  | "Long-term maintenance"
  | "Other";

export const SUSTAINABILITY_MECHANISMS: SustainabilityMechanismName[] = [
  "Community-owned structures",
  "Exit strategy",
  "Capacity building",
  "Institutional ownership transfer",
  "Revenue / cost-recovery model",
  "Policy change",
  "Ecological self-sustainability",
  "Long-term maintenance",
  "Other",
];

export interface SustainabilityMechanism {
  id: string;
  organisationId: string;
  mechanism: SustainabilityMechanismName;
  checked: boolean;
  description?: string;
}

export interface ScalingProfile {
  organisationId: string;
  potentialForReplication: "Yes" | "No";
  potentialGeographies?: string;
  targetAudienceSize?: string;
  potentialTimeline?: string;
  scalingChallenges?: string;
  requiredModifications?: string;
}

export interface ConvergenceProfile {
  organisationId: string;
  governmentSchemes?: string;
  nationalInternationalGoals?: string;
}
