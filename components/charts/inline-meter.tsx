import { cn } from "@/lib/utils";
import { STATUS } from "@/lib/chart-colors";

export function InlineMeter({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const color = clamped >= 85 ? STATUS.good : clamped >= 60 ? STATUS.warning : STATUS.critical;

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full")} style={{ width: `${clamped}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-medium tabular-nums text-foreground">{pct}%</span>
    </div>
  );
}
