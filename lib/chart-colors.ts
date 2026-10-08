/**
 * Fixed color-slot assignments for every chart in the app.
 *
 * Per the dataviz skill: categorical hues are assigned in a FIXED order and
 * never cycled or reassigned per-chart. A single semantic convention is used
 * everywhere a "planned vs actual vs variance" or "target vs achieved" pair
 * appears, so a reader who learns "blue = planned" in one panel can read
 * every other panel the same way.
 *
 * Validated against scripts/validate_palette.js (dataviz skill) — worst
 * adjacent CVD ΔE clears the ≥8 target on both light and dark surfaces.
 */

export const CHART_SURFACE = "#fcfcfb";

// Categorical — fixed order, never cycled. A chart needing a 6th+ series
// should fold extras into "Other" rather than reaching past slot 5.
export const SERIES = {
  planned: "#2a78d6", // slot 1 — ALWAYS "planned / target / budgeted / first value"
  actual: "#eb6834", // slot 2 — ALWAYS "actual / achieved / second value"
  variance: "#1baf7a", // slot 3 — ALWAYS "variance / delta"
  slot4: "#eda100",
  slot5: "#e87ba4",
} as const;

export const CATEGORICAL_SEQUENCE = [SERIES.planned, SERIES.actual, SERIES.variance, SERIES.slot4, SERIES.slot5];

// Status — reserved, never reused as a categorical series. Pairs with an
// icon + label, never color alone.
export const STATUS = {
  good: "#0ca30c", // Submitted / Resolved / Achieved
  warning: "#fab219", // In Progress / Emerging
  muted: "#898781", // Not Started (neutral, not "bad")
  critical: "#d03b3b", // validation error / Active risk
} as const;

// Single-hue sequential ramp — magnitude rankings (ranked bars), light -> dark
export const SEQUENTIAL = ["#cfe3f7", "#9cc3ec", "#6aa3e0", "#2a78d6", "#1a5aa8"];

export function statusColor(status: "Submitted" | "In Progress" | "Not Started"): string {
  if (status === "Submitted") return STATUS.good;
  if (status === "In Progress") return STATUS.warning;
  return STATUS.muted;
}

// Decorative, one-off accents for KPI-card icon chips — each icon stands
// alone (not a comparable data series), so these aren't bound by the fixed
// categorical order above; chosen to read as a varied, tasteful set.
export const ICON_ACCENTS = [
  "#2a78d6", // blue
  "#0ca30c", // green
  "#1baf7a", // teal
  "#eda100", // amber
  "#e87ba4", // pink
  "#7c5cd6", // violet
  "#eb6834", // orange
  "#0e9bb3", // cyan
];

export function orgStatusColor(status: "Ongoing" | "Completed" | "Extended"): string {
  if (status === "Completed") return SERIES.planned;
  if (status === "Extended") return STATUS.warning;
  return STATUS.good;
}
