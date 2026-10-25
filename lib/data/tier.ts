export type GranteeTier = "A" | "B" | "C";

const CRORE = 1_00_00_000;

/** PRD §1 guidance panel definitions: Tier A ≤ ₹1cr, Tier B >₹1cr–≤₹5cr, Tier C >₹5cr. Computed from the org's cumulative grant received rather than stored separately, so it can never drift out of sync with the actual figure. */
export function tierForGrant(cumulativeGrantReceived: number): GranteeTier {
  if (cumulativeGrantReceived <= 1 * CRORE) return "A";
  if (cumulativeGrantReceived <= 5 * CRORE) return "B";
  return "C";
}

export const TIER_LABEL: Record<GranteeTier, string> = {
  A: "Tier A — Grant ≤ ₹1 crore",
  B: "Tier B — Grant > ₹1 crore to ≤ ₹5 crore",
  C: "Tier C — Grant > ₹5 crore",
};
