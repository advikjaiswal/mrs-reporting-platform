import { prisma } from "@/lib/db/client";
import { orgScopeWhere, canAccessOrg, type AppUser } from "@/lib/authz/scope";

/** PRD §9.1/§9.2 — document metadata browsing, RBAC-scoped the same way organisations are. */
export async function getScopedAttachments(user: AppUser, organisationId?: string) {
  const orgWhere = organisationId ? { id: organisationId, ...orgScopeWhere(user) } : orgScopeWhere(user);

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
