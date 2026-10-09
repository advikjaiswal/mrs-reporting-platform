import { FileStack, FileCheck2, FileClock } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { DocumentsTable } from "@/components/dashboard/documents-table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { allDocumentsJoined } from "@/data/selectors";

export default function DocumentsPage() {
  const documents = allDocumentsJoined();
  const financial = documents.filter((d) => d.section === "Financials").length;
  const evidence = documents.filter((d) => d.section !== "Financials").length;

  return (
    <>
      <Topbar title="Documents" subtitle="Every supporting document uploaded across the portfolio" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-3">
          <KpiStatCard icon={FileStack} label="Total Documents" value={String(documents.length)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={FileCheck2} label="Financial Documents" value={String(financial)} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={FileClock} label="Other Evidence" value={String(evidence)} color={ICON_ACCENTS[2]} />
        </KpiRow>

        <ChartPanel title="Document Library">
          <DocumentsTable documents={documents} />
        </ChartPanel>
      </div>
    </>
  );
}
