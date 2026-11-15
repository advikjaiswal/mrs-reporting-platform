import { IndianRupee, Wallet, PiggyBank, Percent } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SERIES, ICON_ACCENTS } from "@/lib/chart-colors";
import { SHORT_CATEGORY_LABEL } from "@/lib/financial-labels";
import { formatCr } from "@/lib/format";
import { getPortfolioFinancials, getPortfolioKpis, organisationSummaryRows } from "@/data/selectors";

export default function FinancialsPage() {
  const financials = getPortfolioFinancials();
  const kpis = getPortfolioKpis();
  const rows = organisationSummaryRows().sort((a, b) => b.grantReceivedCr - a.grantReceivedCr);
  const totalVariance = kpis.totalGrantReceived - kpis.totalExpenditure;

  return (
    <>
      <Topbar title="Financials" subtitle="Budget, actual expenditure and variance across the whole portfolio" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={IndianRupee} label="Total Grant Received" value={formatCr(kpis.totalGrantReceived)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={Wallet} label="Total Expenditure" value={formatCr(kpis.totalExpenditure)} subStat={`${kpis.expenditurePctOfGrant}% of grant received`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={PiggyBank} label="Unspent / Variance" value={formatCr(totalVariance)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Percent} label="Overhead Cap" value="5%" subStat="per grant agreement" color={ICON_ACCENTS[3]} />
        </KpiRow>

        <ChartPanel title="Expenditure by Category (₹ Cr)">
          <GroupedBarChart
            categoryKey="category"
            data={financials.map((f) => ({
              category: SHORT_CATEGORY_LABEL[f.category as keyof typeof SHORT_CATEGORY_LABEL],
              budgeted: Number((f.budgeted / 1_00_00_000).toFixed(2)),
              actual: Number((f.actual / 1_00_00_000).toFixed(2)),
              variance: Number(((f.budgeted - f.actual) / 1_00_00_000).toFixed(2)),
            }))}
            series={[
              { key: "budgeted", label: "Budgeted", color: SERIES.planned },
              { key: "actual", label: "Actual Expenditure", color: SERIES.actual },
              { key: "variance", label: "Variance", color: SERIES.variance },
            ]}
            format="currency-cr"
            height={300}
          />
        </ChartPanel>

        <ChartPanel title="Expenditure by Category — Full Breakdown">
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
              {financials.map((f) => (
                <TableRow key={f.category}>
                  <TableCell className="font-medium">{f.category}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCr(f.budgeted)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCr(f.actual)}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{formatCr(f.budgeted - f.actual)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="font-semibold">Total</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatCr(kpis.totalGrantReceived)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatCr(kpis.totalExpenditure)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatCr(totalVariance)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </ChartPanel>

        <ChartPanel title="Grant Received &amp; Expenditure by Organisation">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead className="text-right">Grant Received (₹ Cr)</TableHead>
                <TableHead className="text-right">Expenditure (₹ Cr)</TableHead>
                <TableHead className="text-right">Utilisation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.slug}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.grantReceivedCr.toFixed(1)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.expenditureCr.toFixed(1)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.grantReceivedCr > 0 ? Math.round((r.expenditureCr / r.grantReceivedCr) * 100) : 0}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
