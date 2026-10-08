export type OutcomeCategory =
  | "Income"
  | "Knowledge & Skills"
  | "Practices"
  | "Behaviour/Attitudes"
  | "Ecological Change";

export const OUTCOME_CATEGORIES: OutcomeCategory[] = [
  "Income",
  "Knowledge & Skills",
  "Practices",
  "Behaviour/Attitudes",
  "Ecological Change",
];

export interface OutcomeIndicator {
  id: string;
  organisationId: string;
  programmeId: string;
  category: OutcomeCategory;
  outcomeObserved: string;
  stakeholderType: string;
  beneficiaryCount: number;
  target: number;
  actual: number;
  evidence?: string;
}
