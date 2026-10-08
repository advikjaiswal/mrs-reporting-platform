"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltipCard } from "./chart-tooltip";
import { ChartLegend } from "./chart-legend";

export interface StackedSeries {
  key: string;
  label: string;
  color: string;
}

interface StackedBarChartProps {
  data: Record<string, string | number>[];
  categoryKey: string;
  series: StackedSeries[];
  height?: number;
}

/** Horizontal stacked bars — part-to-whole by category, with a 2px surface gap between segments. */
export function StackedBarChart({ data, categoryKey, series, height }: StackedBarChartProps) {
  const rowHeight = 40;
  const chartHeight = height ?? Math.max(140, data.length * rowHeight);

  return (
    <div>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }} barCategoryGap={14}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey={categoryKey}
            width={90}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
            content={({ active, label, payload }) => {
              if (!payload) return null;
              return (
                <ChartTooltipCard
                  active={active}
                  title={label as string}
                  rows={payload.map((p) => ({ label: p.name as string, value: String(p.value), color: p.color }))}
                />
              );
            }}
          />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stackId="stack"
              fill={s.color}
              stroke="var(--card)"
              strokeWidth={2}
              maxBarSize={20}
              radius={i === series.length - 1 ? [0, 3, 3, 0] : i === 0 ? [3, 0, 0, 3] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ChartLegend entries={series.map((s) => ({ label: s.label, color: s.color }))} />
    </div>
  );
}
