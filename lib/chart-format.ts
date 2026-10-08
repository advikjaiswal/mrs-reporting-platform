export type FormatKind = "plain" | "indian" | "percent" | "currency-cr" | "currency-lakh";

/**
 * Chart components take a `format` string instead of a formatter function.
 * Recharts chart components are Client Components; a function prop can't be
 * passed to them from a Server Component page, so formatting is resolved
 * here (inside the client boundary) instead of threaded in from outside.
 *
 * Values are assumed already scaled by the caller (e.g. divided into ₹ Cr
 * or ₹ Lakh units before being placed in chart data) — this only adds the
 * display suffix/prefix, it does not convert units.
 */
export function formatValue(kind: FormatKind | undefined, value: number): string {
  switch (kind) {
    case "indian":
      return new Intl.NumberFormat("en-IN").format(value);
    case "percent":
      return `${value.toFixed(0)}%`;
    case "currency-cr":
      return `₹${value.toFixed(1)} Cr`;
    case "currency-lakh":
      return `₹${value.toFixed(1)} L`;
    default:
      return new Intl.NumberFormat("en-IN").format(value);
  }
}
