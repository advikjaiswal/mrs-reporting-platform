import type { ProjectStatus, SubmissionStatus, ThematicArea } from "./common";

export interface Organisation {
  id: string;
  slug: string;
  name: string;
  logoInitials: string;
  thematicAreas: ThematicArea[];
  states: string[];
  districts: string[];
  orgType: string;
  verified: boolean;
  orgStatus: ProjectStatus;
  reportingYear: string;
  submissionStatus: SubmissionStatus;
  grant: {
    cumulativeReceived: number; // in ₹
    cumulativeExpenditure: number; // in ₹
  };
  beneficiaries: {
    direct: number;
    indirect: number;
  };
  achievement: {
    outputPct: number;
    outcomePct: number;
  };
  // Detail-panel rollups — intentionally a separate metric from `achievement`
  // above (count of targets met, vs. the headline KPI's own weighting).
  outputRollup: { totalTargets: number; achieved: number };
  outcomeRollup: { totalIndicators: number; achieved: number };
  impactStatements: {
    observed: number;
    emerging: number;
  };
  programmeIds: string[];
}
