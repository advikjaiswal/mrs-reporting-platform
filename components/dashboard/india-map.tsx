"use client";

import { useState } from "react";
import { INDIA_OUTLINE_PATH, stateXY } from "@/lib/india-geo";
import { SERIES } from "@/lib/chart-colors";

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
  | { mode: "national"; data: NationalDatum[]; legendLabel?: string; onStateClick?: (state: string) => void }
  | { mode: "state"; callouts: StateCallout[] };

const SIZE_STEPS = [
  { max: 2, r: 4, label: "1–2" },
  { max: 5, r: 6, label: "3–5" },
  { max: 10, r: 8, label: "6–10" },
  { max: Infinity, r: 11, label: ">10" },
];

function radiusFor(count: number) {
  return SIZE_STEPS.find((s) => count <= s.max)?.r ?? 11;
}

export function IndiaMap(props: IndiaMapProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-[180px] w-auto flex-1" role="img" aria-label="Map of India showing programme coverage by state">
        <path d={INDIA_OUTLINE_PATH} fill="var(--muted)" stroke="var(--border)" strokeWidth={0.6} />
        {props.mode === "national" &&
          props.data.map((d) => {
            const { x, y } = stateXY(d.state);
            const r = radiusFor(d.count);
            return (
              <g
                key={d.state}
                onMouseEnter={() => setHovered(d.state)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => props.mode === "national" && props.onStateClick?.(d.state)}
                className={props.onStateClick ? "cursor-pointer" : undefined}
              >
                <circle cx={x} cy={y} r={r / 4} fill={SERIES.planned} fillOpacity={hovered === d.state ? 0.95 : 0.7} stroke="var(--card)" strokeWidth={0.6} />
                {hovered === d.state && (
                  <text x={x} y={y - r / 4 - 2} textAnchor="middle" fontSize={3.2} fill="var(--foreground)">
                    {d.state} · {d.count}
                  </text>
                )}
              </g>
            );
          })}
        {props.mode === "state" &&
          props.callouts.map((c) => {
            const { x, y } = stateXY(c.state);
            return (
              <g key={c.state}>
                <circle cx={x} cy={y} r={2.2} fill={SERIES.planned} stroke="var(--card)" strokeWidth={0.6} />
              </g>
            );
          })}
      </svg>

      {props.mode === "national" && (
        <div className="shrink-0 space-y-1.5">
          <p className="text-[11px] font-medium text-muted-foreground">{props.legendLabel ?? "Number of programmes"}</p>
          {SIZE_STEPS.map((s) => (
            <div key={s.label} className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="inline-block shrink-0 rounded-full" style={{ width: s.r, height: s.r, backgroundColor: SERIES.planned, opacity: 0.7 }} />
              {s.label}
            </div>
          ))}
        </div>
      )}

      {props.mode === "state" && (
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
      )}
    </div>
  );
}
