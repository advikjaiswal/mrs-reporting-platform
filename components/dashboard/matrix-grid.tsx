import { cn } from "@/lib/utils";

/**
 * A generic row × column count matrix with heat-colored cells — used for the Risk Severity
 * Matrix (category × status), the Theory of Change Assumption Status "matrix" (org ×
 * validated/challenged/unintended), and the Sustainability Mechanism matrix (mechanism ×
 * functionality status). One component, three uses, per the dataviz skill's "sequential =
 * one hue, light→dark" rule for a magnitude grid — never a rainbow of unrelated hues.
 */
export function MatrixGrid({
  rows,
  columns,
  cell,
  onCellClick,
}: {
  rows: string[];
  columns: { key: string; label: string; color: string }[];
  /** count for this row/column combination */
  cell: (row: string, columnKey: string) => number;
  onCellClick?: (row: string, columnKey: string) => void;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-xs text-muted-foreground">No data reported yet.</p>;

  const max = Math.max(1, ...rows.flatMap((r) => columns.map((c) => cell(r, c.key))));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className="px-2 py-1.5 text-left font-medium text-muted-foreground"></th>
            {columns.map((c) => (
              <th key={c.key} className="min-w-[88px] px-2 py-1.5 text-center font-medium text-muted-foreground">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <td className="max-w-[160px] truncate px-2 py-1.5 font-medium text-foreground" title={r}>
                {r}
              </td>
              {columns.map((c) => {
                const count = cell(r, c.key);
                const intensity = count === 0 ? 0 : 0.18 + 0.72 * (count / max);
                return (
                  <td key={c.key} className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      disabled={!onCellClick || count === 0}
                      onClick={() => onCellClick?.(r, c.key)}
                      className={cn("inline-flex size-9 items-center justify-center rounded-md text-sm font-semibold tabular-nums transition-opacity", onCellClick && count > 0 && "cursor-pointer hover:opacity-80")}
                      style={{ backgroundColor: count > 0 ? c.color : "var(--muted)", opacity: count > 0 ? intensity + 0.2 : 1, color: count > 0 ? "#fff" : "var(--muted-foreground)" }}
                    >
                      {count > 0 ? count : "—"}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
