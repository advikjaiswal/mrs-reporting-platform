import { FINANCIAL_CATEGORIES, type FinancialLine } from "@/types";
import { organisations } from "./organisations";

/**
 * Category weights (sum to 1.0) applied to each organisation's total
 * budgeted/actual figures. Generating rows this way — rather than hand
 * typing 8 orgs x 8 categories — guarantees every org's financial lines
 * sum exactly back to its grant.cumulativeReceived / cumulativeExpenditure
 * in data/organisations.ts, so the portfolio-level and org-level financial
 * charts can never drift out of reconciliation with the KPI cards.
 */
const CATEGORY_WEIGHTS: Record<(typeof FINANCIAL_CATEGORIES)[number], number> = {
  "Personnel & Salaries": 0.3,
  "Travel & Field Operations": 0.12,
  "Community Engagement & Events": 0.1,
  "Equipment, Materials, Inputs": 0.15,
  "Research, Documentation, Publications": 0.08,
  "Capacity Building": 0.1,
  "Monitoring & Evaluation": 0.1,
  Overheads: 0.05,
};

function round1000(value: number): number {
  return Math.round(value / 1000) * 1000;
}

export const financialLines: FinancialLine[] = organisations.flatMap((org) =>
  FINANCIAL_CATEGORIES.map((category, i) => {
    const weight = CATEGORY_WEIGHTS[category];
    return {
      id: `fin-${org.id}-${i}`,
      organisationId: org.id,
      fyYear: org.reportingYear,
      category,
      budgeted: round1000(org.grant.cumulativeReceived * weight),
      actual: round1000(org.grant.cumulativeExpenditure * weight),
    };
  })
);

export function getFinancialsByOrg(organisationId: string): FinancialLine[] {
  return financialLines.filter((f) => f.organisationId === organisationId);
}

/** Aggregates every org's lines into one 8-row portfolio-level summary. */
export function getPortfolioFinancials(): { category: string; budgeted: number; actual: number }[] {
  return FINANCIAL_CATEGORIES.map((category) => {
    const rows = financialLines.filter((f) => f.category === category);
    return {
      category,
      budgeted: rows.reduce((sum, r) => sum + r.budgeted, 0),
      actual: rows.reduce((sum, r) => sum + r.actual, 0),
    };
  });
}
