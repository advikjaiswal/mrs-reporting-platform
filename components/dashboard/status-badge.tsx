import { CheckCircle2, CircleDot, CircleDashed } from "lucide-react";
import { statusColor } from "@/lib/chart-colors";
import type { SubmissionStatus } from "@/types";

const ICONS = {
  Submitted: CheckCircle2,
  "In Progress": CircleDot,
  "Not Started": CircleDashed,
};

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const color = statusColor(status);
  const Icon = ICONS[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ backgroundColor: `color-mix(in oklch, ${color}, white 85%)`, color }}
    >
      <Icon className="size-3" />
      {status}
    </span>
  );
}

export function ProjectStatusDot({ status }: { status: "Ongoing" | "Completed" | "Extended" }) {
  const color = status === "Completed" ? "#2a78d6" : status === "Extended" ? "#fab219" : "#0ca30c";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
      {status}
    </span>
  );
}
