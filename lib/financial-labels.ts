import type { FinancialCategory } from "@/types";

/** Short axis-friendly labels for the 8 expenditure categories — the full names collide when 8 categories share a narrow chart panel. */
export const SHORT_CATEGORY_LABEL: Record<FinancialCategory, string> = {
  "Personnel & Salaries": "Personnel",
  "Travel & Field Operations": "Travel",
  "Community Engagement & Events": "Community",
  "Equipment, Materials, Inputs": "Equipment",
  "Research, Documentation, Publications": "Research",
  "Capacity Building": "Capacity",
  "Monitoring & Evaluation": "M&E",
  Overheads: "Overheads",
};
