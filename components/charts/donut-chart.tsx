"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartTooltipCard } from "./chart-tooltip";
import { ChartLegend } from "./chart-legend";
import { formatValue, type FormatKind } from "@/lib/chart-format";

export interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutDatum[];
  centerValue: string | number;
  centerLabel: string;
  format?: FormatKind;
  height?: number;
}

export function DonutChart({ data, centerValue, centerLabel, format, height = 200 }: DonutChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const fmt = (v: number) => formatValue(format, v);

  return (
    <div>
      <div className="relative" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="90%"
              paddingAngle={2}
              stroke="var(--chart-surface, var(--card))"
              strokeWidth={2}
            >
              {data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              // Pinned to the top-left corner rather than following the cursor — a mouse-
              // following tooltip on a donut this small tends to land inside the ring's own
              // hole, directly on top of the center value/label (client-reported overlap).
              position={{ x: 4, y: 0 }}
              content={({ active, payload }) => {
                const p = payload?.[0];
                if (!p) return null;
                const value = p.value as number;
                const pct = total > 0 ? Math.round((value / total) * 100) : 0;
                return (
                  <ChartTooltipCard
                    active={active}
                    rows={[{ label: p.name as string, value: `${fmt(value)} (${pct}%)`, color: p.payload.color }]}
                  />
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold text-foreground">{centerValue}</span>
          <span className="max-w-[80px] text-center text-[11px] leading-tight text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <ChartLegend entries={data.map((d) => ({ label: `${d.label} ${fmt(d.value)}`, color: d.color }))} />
    </div>
  );
}
