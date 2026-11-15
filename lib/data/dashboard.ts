import { prisma } from "@/lib/db/client";
import { orgScopeWhere, type AppUser } from "@/lib/authz/scope";
import { CURRENT_FY_LABEL, type RealOrgSummary } from "./organisations";
import { getSchemaVersionById, mcaCompletion } from "./forms";
import { aggregateProjectCounts } from "./project-counts";
import { tierForGrant } from "./tier";

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * PRD §11.2 — Portfolio KPI cards, computed from real submitted data within this
 * user's RBAC scope. Takes an already-scoped (and optionally dashboard-filtered —
 * checklist §6 "filters for reporting year, tier and project") summaries array
 * rather than re-fetching, so the KPI row and every chart on the page agree on
 * exactly the same set of organisations.
 */
export async function getPortfolioKpis(summaries: RealOrgSummary[]) {
  const orgs = summaries.map((s) => s.org);

  const totalGrantReceived = orgs.reduce((s, o) => s + o.grant.cumulativeReceived, 0);
  const totalExpenditure = orgs.reduce((s, o) => s + o.grant.cumulativeExpenditure, 0);
  const totalDirect = orgs.reduce((s, o) => s + o.beneficiaries.direct, 0);
  const totalIndirect = orgs.reduce((s, o) => s + o.beneficiaries.indirect, 0);
  const totalObserved = orgs.reduce((s, o) => s + o.impactStatements.observed, 0);
  const totalEmerging = orgs.reduce((s, o) => s + o.impactStatements.emerging, 0);
  const submitted = orgs.filter((o) => o.submissionStatus === "Submitted").length;
  const inProgress = orgs.filter((o) => o.submissionStatus === "In Progress").length;
  const notStarted = orgs.filter((o) => o.submissionStatus === "Not Started").length;

  const projectCounts = aggregateProjectCounts(summaries.map((s) => s.submission?.answers));

  return {
    totalOrganisations: orgs.length,
    totalProgrammes: projectCounts.total,
    ongoingProgrammes: projectCounts.ongoing,
    completedProgrammes: projectCounts.completed,
    totalGrantReceived,
    totalExpenditure,
    expenditurePctOfGrant: totalGrantReceived > 0 ? Math.round((totalExpenditure / totalGrantReceived) * 100) : 0,
    totalBeneficiaries: totalDirect + totalIndirect,
    directBeneficiaries: totalDirect,
    indirectBeneficiaries: totalIndirect,
    overallOutputAchievement: average(orgs.map((o) => o.achievement.outputPct)),
    overallOutcomeAchievement: average(orgs.map((o) => o.achievement.outcomePct)),
    totalImpactStatements: totalObserved + totalEmerging,
    observedImpactStatements: totalObserved,
    emergingImpactStatements: totalEmerging,
    submissionStatus: { submitted, inProgress, notStarted, total: orgs.length },
  };
}

/** PRD §11.9 — Compliance Dashboard: submission status + MCA-mandatory field completion across the user's scope. */
export async function getComplianceSummary(user: AppUser) {
  const orgs = await prisma.organisation.findMany({ where: orgScopeWhere(user), select: { id: true, name: true, slug: true } });
  const orgIds = orgs.map((o) => o.id);

  const submissions = await prisma.submission.findMany({
    where: { organisationId: { in: orgIds }, reportingPeriod: { label: CURRENT_FY_LABEL } },
    include: { organisation: { select: { name: true, slug: true } } },
  });

  const submittedBySlug = new Map(submissions.map((s) => [s.organisation.slug, s]));

  // A submission's MCA completion must be measured against the schema it was actually
  // filled under, not whatever is currently active (app/app/report/[orgSlug]/page.tsx's own
  // comment states this explicitly, and app/app/export/organisations/route.ts already does
  // this correctly) — otherwise a schema edit after submission (an MCA field added/removed)
  // silently changes a past submission's completion % with no corresponding change in what
  // the grantee actually filled in.
  const schemaCache = new Map<string, Awaited<ReturnType<typeof getSchemaVersionById>>>();
  async function schemaFor(id: string) {
    if (!schemaCache.has(id)) schemaCache.set(id, await getSchemaVersionById(id));
    return schemaCache.get(id);
  }

  const rows = await Promise.all(
    orgs.map(async (org) => {
      const submission = submittedBySlug.get(org.slug);
      const schema = submission ? await schemaFor(submission.schemaVersionId) : null;
      const answers = submission?.answers as Record<string, Record<string, unknown>> | undefined;
      const grantReceived = Number(answers?.a1?.cumulativeGrantReceived) || 0;
      const completion = submission && schema ? mcaCompletion(schema, answers!, tierForGrant(grantReceived)) : { total: 0, filled: 0, pct: 0 };
      return {
        orgName: org.name,
        orgSlug: org.slug,
        status: submission?.status ?? ("NOT_STARTED" as const),
        submittedAt: submission?.submittedAt ?? null,
        mcaCompletionPct: completion.pct,
      };
    })
  );

  return {
    totalOrgs: orgs.length,
    submitted: submissions.filter((s) => s.status === "SUBMITTED" || s.status === "LOCKED").length,
    pending: orgs.length - submissions.length,
    returned: submissions.filter((s) => s.status === "RETURNED").length,
    draft: submissions.filter((s) => s.status === "DRAFT").length,
    rows,
  };
}
