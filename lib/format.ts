/** Formats a raw rupee amount as crores, e.g. 126000000 -> "₹12.6 Cr" */
export function formatCr(amount: number, fractionDigits = 1): string {
  return `₹${(amount / 1_00_00_000).toFixed(fractionDigits)} Cr`;
}

/** Formats a raw rupee amount as lakhs, e.g. 1800000 -> "₹18.0 L" */
export function formatLakh(amount: number, fractionDigits = 1): string {
  return `₹${(amount / 1_00_000).toFixed(fractionDigits)} L`;
}

/** Indian digit grouping, e.g. 125680 -> "1,25,680" */
export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function formatPercent(value: number, fractionDigits = 0): string {
  return `${value.toFixed(fractionDigits)}%`;
}

export function achievementPct(actual: number, target: number): number {
  if (target <= 0) return 0;
  return Math.round((actual / target) * 100);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
