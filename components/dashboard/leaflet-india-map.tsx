"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, GeoJSON as GeoJSONLayer, useMap } from "react-leaflet";
import type { Layer, PathOptions, LeafletMouseEvent, Path } from "leaflet";
import type { Feature, FeatureCollection } from "geojson";
import { SEQUENTIAL, SERIES } from "@/lib/chart-colors";

interface NationalDatum {
  state: string;
  count: number;
}
interface StateCallout {
  state: string;
  districts: number;
  programmes: number;
}

type LeafletIndiaMapProps =
  | { mode: "national"; data: NationalDatum[]; legendLabel?: string; onStateClick?: (state: string) => void; selectedState?: string }
  | { mode: "state"; callouts: StateCallout[] };

/**
 * Client follow-up — "the map is looking odd and not serving any purpose... use the right
 * shape files and for base layer, use open street maps." Real state (and, in org-spread mode,
 * district) boundaries from DataMeet India's community-maintained shapefiles (CC BY 4.0 —
 * attribution shown in the legend), simplified for the web and committed under public/maps/,
 * over a real OpenStreetMap tile basemap. Dynamically imported by india-map.tsx with
 * `ssr: false` — Leaflet touches `window` at module load and has no server-rendering path.
 */
const geoCache = new Map<string, Promise<FeatureCollection>>();
function loadGeo(url: string): Promise<FeatureCollection> {
  if (!geoCache.has(url)) geoCache.set(url, fetch(url).then((r) => r.json()));
  return geoCache.get(url)!;
}

function sequentialStep(count: number, max: number): string {
  if (count <= 0) return "var(--muted)";
  const ratio = max > 0 ? count / max : 0;
  const idx = Math.min(SEQUENTIAL.length - 1, Math.max(0, Math.ceil(ratio * SEQUENTIAL.length) - 1));
  return SEQUENTIAL[idx];
}

/** The map is mounted inside a card whose own layout (flex/grid, a dynamic import boundary)
 *  isn't necessarily finished when Leaflet first measures its container — Leaflet then caches
 *  that early, often-wrong size internally, so tiles only paint part of the box and every
 *  overlay renders offset from what's visible, even though center/zoom were set correctly.
 *  A one-off `invalidateSize()` + timeout wasn't enough (confirmed live — tiles still only
 *  filled about half the container). A ResizeObserver on the actual container element,
 *  calling `invalidateSize()` on every real size change, is Leaflet's own documented fix for
 *  a map in a dynamically-sized container — it reacts to the real final layout instead of
 *  guessing a delay. */
function InvalidateSizeOnMount() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    map.invalidateSize();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function MapFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <MapContainer center={[22.3, 79.5]} zoom={4} scrollWheelZoom={false} style={{ height: 280, width: "100%" }} className="z-0">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · States/districts: <a href="https://github.com/datameet/maps">DataMeet India</a> (CC BY 4.0)'
        />
        <InvalidateSizeOnMount />
        {children}
      </MapContainer>
    </div>
  );
}

function Legend({ label }: { label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground">
      <span>{label}</span>
      <div className="ml-auto flex items-center gap-1">
        <span>Low</span>
        {SEQUENTIAL.map((c, i) => (
          <span key={i} className="inline-block size-3 rounded-sm" style={{ backgroundColor: c }} />
        ))}
        <span>High</span>
      </div>
    </div>
  );
}

export function LeafletIndiaMap(props: LeafletIndiaMapProps) {
  const [states, setStates] = useState<FeatureCollection | null>(null);
  const [districts, setDistricts] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    loadGeo("/maps/india-states.geojson").then(setStates);
  }, []);
  useEffect(() => {
    if (props.mode === "state") loadGeo("/maps/india-districts.geojson").then(setDistricts);
  }, [props.mode]);

  if (!states) {
    return <div className="flex h-[280px] items-center justify-center rounded-md border border-border bg-muted/30 text-xs text-muted-foreground">Loading map…</div>;
  }

  if (props.mode === "national") {
    const { data, legendLabel, onStateClick, selectedState } = props;
    const countByState = new Map(data.map((d) => [d.state, d.count]));
    const max = Math.max(1, ...data.map((d) => d.count));

    function styleFn(feature?: Feature): PathOptions {
      const name = String(feature?.properties?.state ?? "");
      const count = countByState.get(name) ?? 0;
      const isSelected = selectedState === name;
      return {
        fillColor: sequentialStep(count, max),
        fillOpacity: count > 0 ? 0.75 : 0.2,
        color: isSelected ? SERIES.actual : "#8a8a8a",
        weight: isSelected ? 2.5 : 0.6,
      };
    }

    return (
      <div>
        <MapFrame>
          <GeoJSONLayer
            key={`${JSON.stringify(data)}-${selectedState ?? ""}`}
            data={states}
            style={styleFn}
            onEachFeature={(feature: Feature, layer: Layer) => {
              const name = String(feature.properties?.state ?? "");
              const count = countByState.get(name) ?? 0;
              layer.bindTooltip(`${name}: ${count}`, { sticky: true });
              layer.on({
                mouseover: (e: LeafletMouseEvent) => (e.target as Path).setStyle({ weight: 2 }),
                mouseout: (e: LeafletMouseEvent) => (e.target as Path).setStyle(styleFn(feature)),
                click: () => onStateClick?.(name),
              });
            }}
          />
        </MapFrame>
        <Legend label={legendLabel ?? "Count by state"} />
      </div>
    );
  }

  // mode === "state" — org geographic-spread view: highlight each callout's real state, plus
  // its real districts once that heavier file has loaded.
  const calloutStates = new Set(props.callouts.map((c) => c.state));
  const districtFeatures: FeatureCollection | null = districts
    ? { type: "FeatureCollection", features: districts.features.filter((f) => calloutStates.has(String(f.properties?.state ?? ""))) }
    : null;

  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="min-w-0 flex-1">
        <MapFrame>
          <GeoJSONLayer
            data={states}
            style={(feature?: Feature) => {
              const inSpread = calloutStates.has(String(feature?.properties?.state ?? ""));
              return { fillColor: inSpread ? SERIES.planned : "var(--muted)", fillOpacity: inSpread ? 0.18 : 0.08, color: "#8a8a8a", weight: 0.6 };
            }}
          />
          {districtFeatures && districtFeatures.features.length > 0 && (
            <GeoJSONLayer
              key={JSON.stringify([...calloutStates])}
              data={districtFeatures}
              style={() => ({ fillColor: SERIES.planned, fillOpacity: 0.6, color: "var(--card)", weight: 1 })}
              onEachFeature={(feature: Feature, layer: Layer) => {
                layer.bindTooltip(`${feature.properties?.district}, ${feature.properties?.state}`, { sticky: true });
              }}
            />
          )}
        </MapFrame>
      </div>
      <div className="shrink-0 space-y-2">
        {props.callouts.map((c) => (
          <div key={c.state} className="rounded-md border border-border bg-card px-3 py-1.5 text-xs">
            <p className="font-medium text-foreground">{c.state}</p>
            <p className="text-muted-foreground">
              {c.districts} district{c.districts !== 1 ? "s" : ""} · {c.programmes} programme{c.programmes !== 1 ? "s" : ""}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
