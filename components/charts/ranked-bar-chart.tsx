"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { SEQUENTIAL } from "@/lib/chart-colors";
import { formatValue, type FormatKind } from "@/lib/chart-format";

export interface RankedBarDatum {
  label: string;
  value: number;
}

interface RankedBarChartProps {
  data: RankedBarDatum[];
  color?: string;
  format?: FormatKind;
  height?: number;
}

/**
 * Single-hue horizontal ranking — for "which is biggest" questions
 * (Programmes by Theme, Top Mechanisms, Top Risks), not an identity
 * comparison, so this deliberately does not use the categorical palette.
 */
export function RankedBarChart({ data, color = SEQUENTIAL[3], format, height }: RankedBarChartProps) {
  const fmt = (v: number) => formatValue(format, v);
  const rowHeight = 34;
  const chartHeight = height ?? Math.max(120, data.length * rowHeight);

  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 4 }} barCategoryGap={10}>
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          width={150}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
        />
        {/* No hover Tooltip here, deliberately — every bar already carries its own direct
            value label (below), so a mouse-following tooltip repeating the same category +
            value was pure redundancy, and on short/narrow charts it visibly overlapped the
            bar's own label (client-reported). The direct label is sufficient on its own. */}
        <Bar
          dataKey="value"
          radius={[0, 4, 4, 0]}
          maxBarSize={18}
          label={{ position: "right", fontSize: 12, fill: "var(--muted-foreground)", formatter: (v: unknown) => fmt(Number(v ?? 0)) }}
        >
          {data.map((d) => (
            <Cell key={d.label} fill={color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
