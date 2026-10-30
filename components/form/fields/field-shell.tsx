import type { ReactNode } from "react";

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
          {label}
          {required && <span className="text-destructive" title="Required field" aria-label="Required field">*</span>}
        </label>
        {mcaMandatory && <span className="mt-1 inline-block rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-900">MCA reporting</span>}
        {helpText && <p className="mt-1 text-xs text-muted-foreground">{helpText}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}
