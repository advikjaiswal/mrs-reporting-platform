"use client";

import { Building2, BadgeCheck, FolderKanban, Target, Radio } from "lucide-react";
import { Topbar } from "@/components/shell/topbar";
import { KpiRow } from "@/components/dashboard/kpi-row";
import { KpiStatCard } from "@/components/dashboard/kpi-stat-card";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { OrgCard } from "@/components/dashboard/org-card";
import { OrgSummaryTable } from "@/components/dashboard/org-summary-table";
import { ICON_ACCENTS } from "@/lib/chart-colors";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { livePortfolioKpis, liveOrganisationSummaryRows } from "@/lib/live-selectors";

export default function OrganisationsPage() {
  const { dataset, liveOrgIds } = useLiveDataset();
  const kpis = livePortfolioKpis(dataset);
  const verifiedCount = dataset.organisations.filter((o) => o.verified).length;
  const rows = liveOrganisationSummaryRows(dataset);

  return (
    <>
      <Topbar title="Organisations" subtitle="Every partner organisation funded under the current portfolio" />
      {liveOrgIds.size > 0 && (
        <div className="flex items-center gap-2 border-b border-border bg-[color-mix(in_oklch,var(--chart-3),white_90%)] px-6 py-2 text-xs font-medium text-[#0f6b4a]">
          <Radio className="size-3.5 animate-pulse" />
          Reflecting {liveOrgIds.size} live Annual Report submission{liveOrgIds.size !== 1 ? "s" : ""} from this browser
        </div>
      )}
      <div className="space-y-5 p-6">
        <KpiRow className="xl:grid-cols-4">
          <KpiStatCard icon={Building2} label="Total Organisations" value={String(kpis.totalOrganisations)} color={ICON_ACCENTS[0]} />
          <KpiStatCard icon={BadgeCheck} label="Verified" value={String(verifiedCount)} subStat={`of ${kpis.totalOrganisations}`} color={ICON_ACCENTS[1]} />
          <KpiStatCard icon={FolderKanban} label="Total Programmes" value={String(kpis.totalProgrammes)} color={ICON_ACCENTS[2]} />
          <KpiStatCard icon={Target} label="Avg. Output Achievement" value={`${kpis.overallOutputAchievement}%`} color={ICON_ACCENTS[5]} />
        </KpiRow>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {dataset.organisations.map((org) => (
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
