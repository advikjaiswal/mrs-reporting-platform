interface LegendEntry {
  label: string;
  color: string;
}

/** Shared legend — always rendered for 2+ series per the dataviz skill's accessibility rule. */
export function ChartLegend({ entries }: { entries: LegendEntry[] }) {
  if (entries.length < 2) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {entries.map((entry) => (
        <div key={entry.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.label}
        </div>
      ))}
    </div>
  );
}
