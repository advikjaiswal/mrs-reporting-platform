import { Topbar } from "@/components/shell/topbar";
import { ImpactFilterBar } from "@/components/dashboard/impact-filter-bar";
import { ComparisonPanel } from "@/components/dashboard/comparison-panel";
import { ImpactDashboardSections } from "@/components/dashboard/impact-dashboard-sections";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { CURRENT_FY_LABEL } from "@/lib/data/organisations";
import { getImpactDashboardData, impactDashboardFilterOptions, filterImpactDashboardData, compareOrganisations } from "@/lib/data/impact-dashboard";

/**
 * The portfolio-wide Impact Dashboard — the 14-section analytical view from the client's
 * dashboard spec, distinct from /app/portfolio's operational "who's submitted / tier
 * breakdown" view. Every chart is built from real submitted answers (lib/data/impact-dashboard.ts);
 * global filters, comparison mode, drill-down and export are shared infrastructure, not
 * rebuilt per section.
 */
export default async function ImpactDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ fy?: string; orgs?: string; state?: string; programme?: string; grantType?: string; projectStatus?: string; compare?: string }>;
}) {
  const session = await requireSessionOrRedirect();
  const params = await searchParams;

  const allData = await getImpactDashboardData(session.user);
  const options = impactDashboardFilterOptions(allData);

  // Only one real reporting year exists today — honest about that rather than faking a
  // second year's worth of options. See CLAUDE.md "Not yet done" for the time-series gap.
  const yearMatches = !params.fy || params.fy === CURRENT_FY_LABEL;
  const orgSlugs = params.orgs ? params.orgs.split(",") : undefined;

  const filtered = filterImpactDashboardData(allData, {
    orgSlugs: yearMatches ? orgSlugs : [], // an empty allow-list matches zero orgs — honest "no data for that year"
    state: params.state,
    programme: params.programme,
    grantType: params.grantType,
    projectStatus: params.projectStatus,
  });

  // /review finding (deep-dive pass) — this used to read `allData` directly regardless of
  // `yearMatches`, unlike the normal (non-comparing) path two lines up, which honestly shows
  // "no data for that year" via an empty org allow-list. A hand-crafted `?fy=<wrong
  // year>&compare=1&orgs=a,b` would silently ignore the year filter in comparison mode while
  // the exact same URL without `compare=1` correctly showed nothing — no visible effect today
  // since only one real reporting year exists, but a real filter bypass the moment a second
  // year is added.
  const isComparing = yearMatches && params.compare === "1" && orgSlugs && orgSlugs.length >= 2;
  const comparisonMetrics = isComparing ? compareOrganisations(allData, orgSlugs!) : [];

  return (
    <>
      <Topbar title="Impact Dashboard" subtitle="Portfolio-wide — every chart below is built from real submitted Annual Reports, filterable and exportable." />
      <ImpactFilterBar
        showOrgFilter
        organisations={allData.orgs.map((o) => ({ slug: o.orgSlug, name: o.orgName }))}
        states={options.states}
        programmes={options.programmes}
        grantTypes={options.grantTypes}
        projectStatuses={options.projectStatuses}
        years={[CURRENT_FY_LABEL]}
      />
      <div className="p-6">
        {isComparing ? <ComparisonPanel metrics={comparisonMetrics} /> : <ImpactDashboardSections data={filtered} isPortfolio />}
      </div>
    </>
  );
}
