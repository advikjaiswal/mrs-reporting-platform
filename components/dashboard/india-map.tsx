"use client";

import dynamic from "next/dynamic";

interface NationalDatum {
  state: string;
  count: number;
}
interface StateCallout {
  state: string;
  districts: number;
  programmes: number;
}

type IndiaMapProps =
  | { mode: "national"; data: NationalDatum[]; legendLabel?: string; onStateClick?: (state: string) => void; selectedState?: string }
  | { mode: "state"; callouts: StateCallout[] };

/**
 * Thin wrapper — the real Leaflet implementation (lib "leaflet"/"react-leaflet") lives in
 * leaflet-india-map.tsx and is dynamically imported with `ssr: false`, since Leaflet touches
 * `window` at module load and can't run on the server. Same prop contract as the old
 * stylized-SVG version this replaces, so every existing call site (the real Impact Dashboard,
 * the real app's Portfolio page, and the public mock pages) keeps working unchanged.
 */
const LeafletIndiaMap = dynamic(() => import("./leaflet-india-map").then((m) => m.LeafletIndiaMap), {
  ssr: false,
  loading: () => <div className="flex h-[280px] items-center justify-center rounded-md border border-border bg-muted/30 text-xs text-muted-foreground">Loading map…</div>,
});

export function IndiaMap(props: IndiaMapProps) {
  return <LeafletIndiaMap {...props} />;
}
