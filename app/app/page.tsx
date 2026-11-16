import { redirect } from "next/navigation";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";

export default async function AppIndexPage() {
  const session = await requireSessionOrRedirect();
  const { role, organisationId } = session.user;

  // /review finding (deep-dive pass) — a PARTNER_ORG account with no (or no longer resolvable)
  // organisationId used to fall through to the unconditional redirect below, landing a grantee
  // on /app/portfolio — the portfolio-wide, all-organisations view meant for VIC staff only.
  // Not reachable through this app's own deleteOrganisationAction today (it explicitly deletes
  // the org's users in the same transaction, see app/app/admin/actions.ts), but the schema's
  // own onDelete: SetNull on User.organisationId means this orphaned state IS a real possible
  // row shape, and the consequence (a grantee seeing every other organisation's data) is a real
  // RBAC bypass, not just a UX quirk — worth closing even though nothing in this codebase can
  // reach it today.
  // Org hierarchy (2026-11-16) — a master org (one with its own children, e.g. RMF over its
  // 60 partners) lands on the portfolio-wide view, scoped by orgScopeWhere to itself + its
  // children, same as VIC staff land there scoped to everything. A direct grantee with no
  // children keeps landing on its own single-org page, unchanged.
  if (role === "PARTNER_ORG") {
    const org = organisationId
      ? await prisma.organisation.findUnique({ where: { id: organisationId }, select: { slug: true, _count: { select: { childOrganisations: true } } } })
      : null;
    if (!org) redirect("/login");
    redirect(org._count.childOrganisations > 0 ? "/app/portfolio" : `/app/organisations/${org.slug}`);
  }

  redirect("/app/portfolio");
}
