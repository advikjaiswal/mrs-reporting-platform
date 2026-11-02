import { SERIES, STATUS } from "@/lib/chart-colors";

export interface TargetProgressDatum {
  label: string;
  sublabel?: string;
  target: number;
  actual: number;
}

/** Target-vs-actual progress bars — Output/Outcome Summary's "target vs actual progress bars"
 *  spec. Each row names what's being measured (not just a bare %), with target and actual
 *  values printed alongside the bar so the underlying numbers are never hidden behind the
 *  percentage alone. */
export function TargetProgressList({ data }: { data: TargetProgressDatum[] }) {
  if (data.length === 0) return <p className="py-6 text-center text-xs text-muted-foreground">No indicators reported yet.</p>;

  return (
    <div className="space-y-3">
      {data.map((d, i) => {
        const pct = d.target > 0 ? Math.round((d.actual / d.target) * 100) : 0;
        const clamped = Math.min(100, pct);
        const color = pct >= 100 ? STATUS.good : pct >= 60 ? SERIES.planned : STATUS.warning;
        return (
          <div key={i}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="truncate text-xs font-medium text-foreground" title={d.label}>
                {d.label}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {d.actual.toLocaleString("en-IN")} / {d.target.toLocaleString("en-IN")} ({pct}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full transition-all" style={{ width: `${clamped}%`, backgroundColor: color }} />
            </div>
            {d.sublabel && <p className="mt-0.5 text-[11px] text-muted-foreground">{d.sublabel}</p>}
          </div>
        );
      })}
    </div>
  );
}
