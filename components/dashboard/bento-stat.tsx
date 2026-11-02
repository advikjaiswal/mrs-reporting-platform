import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A larger, bento-grid-style stat tile — distinct from the smaller KpiStatCard used in the
 * operational dashboards. Meant to be mixed with charts in an uneven grid (some tiles span 2
 * columns), the way a bento layout reads: a few headline numbers given real visual weight,
 * not a uniform row of identical cards.
 */
export function BentoStat({
  icon: Icon,
  label,
  value,
  subStat,
  accent,
  span,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  subStat?: string;
  accent: string;
  span?: "1" | "2";
}) {
  return (
    <div className={cn("relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card p-5", span === "2" && "sm:col-span-2")}>
      <div
        className="absolute -right-4 -top-4 flex size-20 items-center justify-center rounded-full opacity-[0.08]"
        style={{ backgroundColor: accent }}
      />
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Icon className="size-3.5" style={{ color: accent }} />
        {label}
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{value}</p>
      {subStat && <p className="mt-1 text-xs text-muted-foreground">{subStat}</p>}
    </div>
  );
}
