import type { ReactNode } from "react";
import { Star } from "lucide-react";

export function FieldShell({
  label,
  helpText,
  required,
  mcaMandatory,
  stacked,
  children,
}: {
  label: string;
  helpText?: string;
  required?: boolean;
  mcaMandatory?: boolean;
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={
        stacked
          ? "grid grid-cols-1 gap-2 border-b border-border py-4"
          : "grid grid-cols-1 gap-2 border-b border-border py-4 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)] sm:gap-6"
      }
    >
      <div>
        <label className="flex items-start gap-1.5 text-sm font-medium text-foreground">
          {mcaMandatory && <Star className="mt-0.5 size-3 shrink-0 fill-[#9c6b25] text-[#9c6b25]" />}
          {label}
          {required && <span className="text-destructive">*</span>}
        </label>
        {helpText && <p className="mt-1 text-xs text-muted-foreground">{helpText}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}
