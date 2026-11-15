import { prisma } from "@/lib/db/client";
import { orgScopeWhere, canAccessOrg, canEditOrg, type AppUser } from "@/lib/authz/scope";
import { THEMATIC_TO_DISPLAY, DISPLAY_TO_THEMATIC, initialsFor } from "./thematic";
import { buildSubmissionOverride, type SubmissionOverride } from "@/lib/submission-transform";
import type { Organisation } from "@/types/organisation";
import type { Organisation as PrismaOrg, Submission as PrismaSubmission } from "@prisma/client";

/** The current reporting period new submissions and dashboards work against. */
export const CURRENT_FY_LABEL = "FY 2025–26";

function emptyBaseOrg(org: PrismaOrg): Organisation {
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    logoInitials: initialsFor(org.name),
    thematicAreas: org.thematicAreas.map((t) => THEMATIC_TO_DISPLAY[t]),
    states: org.states,
    districts: org.districts,
    orgType: org.orgType,
    verified: org.verificationStatus === "VERIFIED",
    orgStatus: "Ongoing",
    reportingYear: org.reportingYear,
    submissionStatus: "Not Started",
    grant: { cumulativeReceived: 0, cumulativeExpenditure: 0 },
    beneficiaries: { direct: 0, indirect: 0 },
    achievement: { outputPct: 0, outcomePct: 0 },
    outputRollup: { totalTargets: 0, achieved: 0 },
    outcomeRollup: { totalIndicators: 0, achieved: 0 },
    impactStatements: { observed: 0, emerging: 0 },
    programmeIds: [],
  };
}

export interface RealOrgSummary {
  org: Organisation;
  submission: PrismaSubmission | null;
  override: SubmissionOverride | null;
}

async function withSubmission(prismaOrg: PrismaOrg): Promise<RealOrgSummary> {
  const base = emptyBaseOrg(prismaOrg);
  const submission = await prisma.submission.findFirst({
    where: { organisationId: prismaOrg.id, reportingPeriod: { label: CURRENT_FY_LABEL } },
    orderBy: { updatedAt: "desc" },
  });

  if (!submission) return { org: base, submission: null, override: null };

  // A RETURNED report has real, previously-submitted data and needs the org's active
  // attention to correct it — "Not Started" (its own previous mapping here) undercounted
  // genuine engagement across every KPI/chart/export this feeds. Matches
  // lib/data/impact-dashboard.ts's parallel computation: any existing, non-terminal
  // submission (DRAFT or RETURNED alike) is "In Progress".
  base.submissionStatus = submission.status === "SUBMITTED" || submission.status === "LOCKED" ? "Submitted" : "In Progress";

  const override = buildSubmissionOverride(base, submission.answers as Record<string, Record<string, unknown>>);
  const merged: Organisation = {
    ...base,
    ...override.org,
    grant: { ...base.grant, ...override.org.grant },
    beneficiaries: { ...base.beneficiaries, ...override.org.beneficiaries },
    achievement: { ...base.achievement, ...override.org.achievement },
    outputRollup: override.org.outputRollup ?? base.outputRollup,
    outcomeRollup: override.org.outcomeRollup ?? base.outcomeRollup,
    impactStatements: override.org.impactStatements ?? base.impactStatements,
  };

  return { org: merged, submission, override };
}

/** All organisations this user may see, each with its current-FY rollup computed from the real submitted answers (if any). RBAC-scoped at the query itself — PRD §14.3. */
export async function getScopedOrgSummaries(user: AppUser): Promise<RealOrgSummary[]> {
  const prismaOrgs = await prisma.organisation.findMany({ where: orgScopeWhere(user), orderBy: { name: "asc" } });
  return Promise.all(prismaOrgs.map(withSubmission));
}

/** A single organisation by slug, or null if it doesn't exist or is outside this user's access scope. */
export async function getScopedOrgBySlug(user: AppUser, slug: string): Promise<RealOrgSummary | null> {
  const prismaOrg = await prisma.organisation.findUnique({ where: { slug } });
  if (!prismaOrg) return null;
  if (!canAccessOrg(user, prismaOrg)) return null;
  return withSubmission(prismaOrg);
}

/** `Organisation` (mock-shaped, display-string thematic areas) -> edit-permission check against the real RBAC rules. */
export function canEditRealOrg(user: AppUser, org: Organisation): boolean {
  return canEditOrg(user, { id: org.id, thematicAreas: org.thematicAreas.map((t) => DISPLAY_TO_THEMATIC[t]) });
}
