"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltipCard } from "./chart-tooltip";
import { ChartLegend } from "./chart-legend";
import { formatValue, type FormatKind } from "@/lib/chart-format";

export interface GroupedSeries {
  key: string;
  label: string;
  color: string;
}

interface GroupedBarChartProps {
  data: Record<string, string | number>[];
  categoryKey: string;
  series: GroupedSeries[];
  format?: FormatKind;
  height?: number;
}

export function GroupedBarChart({ data, categoryKey, series, format, height = 260 }: GroupedBarChartProps) {
  const fmt = (v: number) => formatValue(format, v);
  const longestLabel = Math.max(0, ...data.map((d) => String(d[categoryKey]).length));
  const dense = data.length > 5 || longestLabel > 10;

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: dense ? 22 : 0, left: 0 }} barGap={2} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey={categoryKey}
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            height={dense ? 56 : 48}
            tickMargin={8}
            angle={dense ? -35 : 0}
            textAnchor={dense ? "end" : "middle"}
          />
          <YAxis tickLine={false} axisLine={false} width={36} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
            content={({ active, label, payload }) => {
              if (!payload) return null;
              return (
                <ChartTooltipCard
                  active={active}
                  title={label as string}
                  rows={payload.map((p) => ({ label: p.name as string, value: fmt(p.value as number), color: p.color }))}
                />
              );
            }}
          />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ChartLegend entries={series.map((s) => ({ label: s.label, color: s.color }))} />
    </div>
  );
}
