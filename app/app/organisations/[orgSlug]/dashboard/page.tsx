import { notFound } from "next/navigation";
import { Topbar } from "@/components/shell/topbar";
import { ImpactFilterBar } from "@/components/dashboard/impact-filter-bar";
import { ImpactDashboardSections } from "@/components/dashboard/impact-dashboard-sections";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { canAccessOrg } from "@/lib/authz/scope";
import { CURRENT_FY_LABEL } from "@/lib/data/organisations";
import { getImpactDashboardData, impactDashboardFilterOptions, filterImpactDashboardData } from "@/lib/data/impact-dashboard";
import { prisma } from "@/lib/db/client";

/** The single-organisation Impact Dashboard — the same 14-section component as the
 *  portfolio-wide page, data pre-filtered to this one organisation. */
export default async function OrgImpactDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ fy?: string; state?: string; programme?: string; grantType?: string; projectStatus?: string }>;
}) {
  const session = await requireSessionOrRedirect();
  const { orgSlug } = await params;
  const query = await searchParams;

  const org = await prisma.organisation.findUnique({ where: { slug: orgSlug } });
  if (!org || !canAccessOrg(session.user, org)) notFound();

  const allData = await getImpactDashboardData(session.user);
  const orgData = filterImpactDashboardData(allData, { orgSlugs: [orgSlug] });
  const options = impactDashboardFilterOptions(orgData);

  const yearMatches = !query.fy || query.fy === CURRENT_FY_LABEL;
  const filtered = filterImpactDashboardData(orgData, {
    orgSlugs: yearMatches ? [orgSlug] : [],
    state: query.state,
    programme: query.programme,
    grantType: query.grantType,
    projectStatus: query.projectStatus,
  });

  return (
    <>
      <Topbar title={`${org.name} — Impact Dashboard`} subtitle="Every chart below is built from this organisation's real submitted Annual Report." />
      <ImpactFilterBar states={options.states} programmes={options.programmes} grantTypes={options.grantTypes} projectStatuses={options.projectStatuses} years={[CURRENT_FY_LABEL]} />
      <div className="p-6">
        <ImpactDashboardSections data={filtered} isPortfolio={false} />
      </div>
    </>
  );
}
