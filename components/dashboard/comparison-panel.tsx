import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCr } from "@/lib/format";
import type { OrgComparisonMetrics } from "@/lib/data/impact-dashboard";

/** Side-by-side organisation comparison — one metric per row, one organisation per column, so
 *  differences are easy to scan rather than buried in separate single-org views. */
export function ComparisonPanel({ metrics }: { metrics: OrgComparisonMetrics[] }) {
  if (metrics.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        Select 2 or more organisations from the filter above to compare them side by side.
      </div>
    );
  }

  const rowsDef: { label: string; render: (m: OrgComparisonMetrics) => React.ReactNode }[] = [
    { label: "Grantee Tier", render: (m) => <Badge variant="secondary">Tier {m.tier}</Badge> },
    { label: "Grant Received", render: (m) => formatCr(m.grantReceivedCr * 1_00_00_000) },
    { label: "Expenditure", render: (m) => formatCr(m.expenditureCr * 1_00_00_000) },
    { label: "Fund Utilisation %", render: (m) => `${m.utilisationPct}%` },
    { label: "Output Achievement %", render: (m) => `${m.outputAchievementPct}%` },
    { label: "Outcome Achievement %", render: (m) => `${m.outcomeAchievementPct}%` },
    { label: "States Covered", render: (m) => String(m.statesCovered) },
    { label: "Projects", render: (m) => String(m.projectCount) },
    { label: "Active / Emerging Risks", render: (m) => String(m.activeRisks) },
    { label: "Resolved Risks", render: (m) => String(m.resolvedRisks) },
    { label: "Sustainability Mechanisms", render: (m) => String(m.sustainabilityMechanisms) },
    { label: "SDGs Aligned", render: (m) => String(m.sdgCount) },
  ];

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-48">Metric</TableHead>
            {metrics.map((m) => (
              <TableHead key={m.orgSlug} className="min-w-[160px]">
                <Link href={`/app/organisations/${m.orgSlug}`} className="font-semibold text-primary hover:underline">
                  {m.orgName}
                </Link>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rowsDef.map((row) => (
            <TableRow key={row.label}>
              <TableCell className="font-medium text-muted-foreground">{row.label}</TableCell>
              {metrics.map((m) => (
                <TableCell key={m.orgSlug} className="tabular-nums">
                  {row.render(m)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
