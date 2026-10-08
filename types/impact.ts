import type { ImpactLevel } from "./common";

export interface ImpactStatement {
  id: string;
  organisationId: string;
  kind: "Observed" | "Anticipated";
  level: ImpactLevel;
  stakeholderType: string;
  beneficiaryCount: number;
  statement: string;
  evidence?: string;
}
