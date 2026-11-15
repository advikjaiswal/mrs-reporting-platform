import { prisma } from "@/lib/db/client";
import { orgScopeWhere, canAccessOrg, type AppUser } from "@/lib/authz/scope";

/** PRD §9.1/§9.2 — document metadata browsing, RBAC-scoped the same way organisations are. */
export async function getScopedAttachments(user: AppUser, organisationId?: string) {
  // /review finding (deep-dive pass) — `{ id: organisationId, ...orgScopeWhere(user) }` silently
  // let the scope's own `id` key (set for a PARTNER_ORG caller) clobber the caller-provided
  // `organisationId` via plain object-key collision, rather than requiring both. Not currently
  // exploitable (every call site already re-checks canAccessOrg on the org itself before calling
  // this), but it meant the `organisationId` filter was quietly a no-op for a scoped role instead
  // of an enforced AND — fixed to genuinely intersect both constraints.
  const orgWhere = organisationId ? { AND: [{ id: organisationId }, orgScopeWhere(user)] } : orgScopeWhere(user);

  return prisma.attachment.findMany({
    where: { organisation: orgWhere },
    include: {
      organisation: { select: { name: true, slug: true, reportingYear: true } },
      uploadedBy: { select: { name: true } },
      submission: { select: { status: true, reportingPeriod: { select: { label: true } } } },
    },
    orderBy: { uploadedAt: "desc" },
  });
}

export async function getOrgForDocuments(user: AppUser, slug: string) {
  const org = await prisma.organisation.findUnique({ where: { slug } });
  if (!org || !canAccessOrg(user, org)) return null;
  return org;
}
