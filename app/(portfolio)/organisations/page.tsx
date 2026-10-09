import { Building2, BadgeCheck, FolderKanban, Target } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { OrgCard } from "@/components/dashboard/org-card";
import { OrgSummaryTable } from "@/components/dashboard/org-summary-table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { organisations } from "@/data/organisations";
import { getPortfolioKpis, organisationSummaryRows } from "@/data/selectors";

export default function OrganisationsPage() {
  const kpis = getPortfolioKpis();
  const verifiedCount = organisations.filter((o) => o.verified).length;
  const rows = organisationSummaryRows();

  return (
    <>
      <Topbar title="Organisations" subtitle="Every partner organisation funded under the current portfolio" />
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={Building2} label="Total Organisations" value={String(kpis.totalOrganisations)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={BadgeCheck} label="Verified" value={String(verifiedCount)} subStat={`of ${kpis.totalOrganisations}`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={FolderKanban} label="Total Programmes" value={String(kpis.totalProgrammes)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Target} label="Avg. Output Achievement" value={`${kpis.overallOutputAchievement}%`} color={ICON_ACCENTS[5]} />
        </KpiRow>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {organisations.map((org) => (
            <OrgCard key={org.id} org={org} />
          ))}
        </div>

        <ChartPanel title="All Organisations">
          <OrgSummaryTable rows={rows} />
        </ChartPanel>
      </div>
    </>
  );
}
