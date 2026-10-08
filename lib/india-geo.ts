/**
 * Approximate state centroids as a percentage of the India outline SVG's
 * viewBox, hand-placed against public/maps/india-outline.svg. Not survey
 * accurate — good enough for a mock dashboard's dot-scatter / callout map.
 */
export const STATE_POSITIONS: Record<string, { x: number; y: number }> = {
  "Jammu & Kashmir": { x: 38, y: 6 },
  "Himachal Pradesh": { x: 42, y: 16 },
  Uttarakhand: { x: 48, y: 19 },
  Punjab: { x: 36, y: 18 },
  Rajasthan: { x: 32, y: 30 },
  "Uttar Pradesh": { x: 50, y: 30 },
  Bihar: { x: 60, y: 32 },
  "West Bengal": { x: 66, y: 38 },
  Assam: { x: 76, y: 30 },
  Jharkhand: { x: 60, y: 40 },
  "Madhya Pradesh": { x: 46, y: 42 },
  Gujarat: { x: 28, y: 44 },
  Maharashtra: { x: 40, y: 54 },
  Odisha: { x: 58, y: 50 },
  Chhattisgarh: { x: 52, y: 47 },
  Telangana: { x: 48, y: 60 },
  "Andhra Pradesh": { x: 50, y: 66 },
  Karnataka: { x: 40, y: 68 },
  Goa: { x: 36, y: 64 },
  "Tamil Nadu": { x: 45, y: 82 },
  Kerala: { x: 38, y: 80 },
};

export function stateXY(state: string): { x: number; y: number } {
  return STATE_POSITIONS[state] ?? { x: 50, y: 50 };
}

/**
 * A simplified, stylized India silhouette (0–100 viewBox, aligned with
 * STATE_POSITIONS above). Deliberately approximate, not survey-accurate —
 * this is a mock dashboard's basemap, not a GIS product. Kept as path data
 * here (rather than a static public/ SVG) so the India map component can
 * theme its fill/stroke from CSS tokens and composite data dots over it
 * in one inline SVG.
 */
export const INDIA_OUTLINE_PATH =
  "M36,4 L44,3 L52,8 L58,10 L66,9 L70,14 L78,16 L84,22 L80,28 L74,33 L68,36 " +
  "L70,42 L66,50 L64,58 L62,68 L58,76 L50,84 L42,80 L38,70 L34,60 L30,50 " +
  "L24,44 L28,36 L26,28 L30,18 L34,10 Z";
