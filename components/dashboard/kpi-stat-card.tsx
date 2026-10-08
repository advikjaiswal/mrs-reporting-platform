import type { LucideIcon } from "lucide-react";

interface KpiStatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  subStat?: string;
  color: string;
}

export function KpiStatCard({ icon: Icon, label, value, subStat, color }: KpiStatCardProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
      <div
        className="flex size-9 shrink-0 items-center justify-center rounded-md"
        style={{ backgroundColor: `color-mix(in oklch, ${color}, white 85%)`, color }}
      >
        <Icon className="size-4.5" />
      </div>
      <div className="min-w-0">
        <p className="text-lg font-semibold leading-tight tabular-nums text-foreground">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        {subStat && <p className="mt-0.5 text-[11px] text-muted-foreground/80">{subStat}</p>}
      </div>
    </div>
  );
}
