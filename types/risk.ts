import type { Likelihood } from "./common";

export interface Risk {
  id: string;
  organisationId: string;
  riskType: string;
  riskFaced: string;
  mitigation: string;
  effect: string;
  likelihood: Likelihood;
  status: "Resolved" | "Active" | "Emerging";
}
