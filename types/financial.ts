export type FinancialCategory =
  | "Personnel & Salaries"
  | "Travel & Field Operations"
  | "Community Engagement & Events"
  | "Equipment, Materials, Inputs"
  | "Research, Documentation, Publications"
  | "Capacity Building"
  | "Monitoring & Evaluation"
  | "Overheads";

export const FINANCIAL_CATEGORIES: FinancialCategory[] = [
  "Personnel & Salaries",
  "Travel & Field Operations",
  "Community Engagement & Events",
  "Equipment, Materials, Inputs",
  "Research, Documentation, Publications",
  "Capacity Building",
  "Monitoring & Evaluation",
  "Overheads",
];

export interface FinancialLine {
  id: string;
  organisationId: string;
  fyYear: string;
  category: FinancialCategory;
  budgeted: number;
  actual: number;
}

export interface ReceiptLine {
  id: string;
  organisationId: string;
  fyYear: string;
  label: string;
  amount: number;
}
