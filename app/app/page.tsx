import { redirect } from "next/navigation";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";

export default async function AppIndexPage() {
  const session = await requireSessionOrRedirect();
  const { role, organisationId } = session.user;

  if (role === "PARTNER_ORG" && organisationId) {
    const org = await prisma.organisation.findUnique({ where: { id: organisationId }, select: { slug: true } });
    redirect(org ? `/app/organisations/${org.slug}` : "/login");
  }

  redirect("/app/portfolio");
}
