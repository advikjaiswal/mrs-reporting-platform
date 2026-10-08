"use client";

interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  title?: string;
  rows?: TooltipRow[];
}

/** Shared tooltip shell — every Recharts chart in the app renders through this for a consistent look. */
export function ChartTooltipCard({ active, title, rows }: ChartTooltipProps) {
  if (!active || !rows || rows.length === 0) return null;
  return (
    <div className="min-w-[140px] rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      {title && <p className="mb-1 font-medium text-popover-foreground">{title}</p>}
      <div className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              {row.color && <span className="size-2 rounded-full" style={{ backgroundColor: row.color }} />}
              {row.label}
            </span>
            <span className="font-medium tabular-nums text-popover-foreground">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
