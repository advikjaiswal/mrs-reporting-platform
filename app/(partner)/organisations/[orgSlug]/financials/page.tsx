"use client";

import { useParams, notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SERIES } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { formatLakh } from "@/lib/format";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug, liveOrgFinancialSummary } from "@/lib/live-selectors";

export default function OrgFinancialsPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  const lines = liveOrgFinancialSummary(dataset, org.id);
  const totalBudgeted = lines.reduce((s, l) => s + l.budgeted, 0);
  const totalActual = lines.reduce((s, l) => s + l.actual, 0);

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Expenditure by Category (₹ Lakh)">
        {lines.length > 0 ? (
          <GroupedBarChart
            categoryKey="category"
            data={lines.map((l) => ({
              category: SHORT_CATEGORY_LABEL[l.category as keyof typeof SHORT_CATEGORY_LABEL],
              budgeted: Number((l.budgeted / 1_00_000).toFixed(1)),
              actual: Number((l.actual / 1_00_000).toFixed(1)),
            }))}
            series={[
              { key: "budgeted", label: "Budgeted", color: SERIES.planned },
              { key: "actual", label: "Actual", color: SERIES.actual },
            ]}
            format="currency-lakh"
            height={280}
          />
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">No expenditure recorded yet.</p>
        )}
      </ChartPanel>

      <ChartPanel title="Annual Financial Statement">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Budgeted</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">Variance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l) => (
              <TableRow key={l.category}>
                <TableCell className="font-medium">{l.category}</TableCell>
                <TableCell className="text-right tabular-nums">{formatLakh(l.budgeted)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatLakh(l.actual)}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{formatLakh(l.budgeted - l.actual)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatLakh(totalBudgeted)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatLakh(totalActual)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{formatLakh(totalBudgeted - totalActual)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </ChartPanel>
    </div>
  );
}
