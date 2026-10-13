"use client";

import { CheckCircle2, Circle, CircleDashed, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FormSection, SectionStatus } from "@/types";

const STATUS_ICON: Record<SectionStatus, typeof CheckCircle2> = {
  Completed: CheckCircle2,
  Partial: Circle,
  Pending: CircleDashed,
  Error: AlertCircle,
};

const STATUS_COLOR: Record<SectionStatus, string> = {
  Completed: "#0ca30c",
  Partial: "#fab219",
  Pending: "#898781",
  Error: "#d03b3b",
};

export function FormSectionNav({
  sections,
  statuses,
  activeId,
  onSelect,
}: {
  sections: FormSection[];
  statuses: Record<string, SectionStatus>;
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="max-h-48 w-full shrink-0 overflow-y-auto border-border sm:max-h-none sm:w-64 sm:border-r">
      <div className="flex gap-1 overflow-x-auto p-2 sm:flex-col sm:overflow-visible">
        {sections.map((s) => {
          const status = statuses[s.id] ?? "Pending";
          const Icon = STATUS_ICON[status];
          const active = s.id === activeId;
          return (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={cn(
                "flex shrink-0 items-start gap-2.5 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
                active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0" style={{ color: STATUS_COLOR[status] }} />
              <span className="min-w-0">
                <span className="block whitespace-nowrap font-medium sm:whitespace-normal">
                  {s.code} — {s.title}
                </span>
                {(s.core || s.mcaMandatory) && (
                  <span className="text-[11px] text-muted-foreground">
                    {[s.core && "Core", s.mcaMandatory && "MCA mandatory"].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
