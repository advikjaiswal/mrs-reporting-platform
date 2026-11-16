import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { RealAppSidebar } from "@/components/shell/real-app-sidebar";

export default async function RealAppLayout({ children }: { children: ReactNode }) {
  const session = await requireSessionOrRedirect();
  const { role, organisationId, name } = session.user;

  let orgSlug: string | undefined;
  let isMasterOrg = false;
  if (role === "PARTNER_ORG" && organisationId) {
    const { prisma } = await import("@/lib/db/client");
    const org = await prisma.organisation.findUnique({ where: { id: organisationId }, select: { slug: true, _count: { select: { childOrganisations: true } } } });
    orgSlug = org?.slug;
    isMasterOrg = (org?._count.childOrganisations ?? 0) > 0;
  }

  return (
    <SidebarProvider>
      <RealAppSidebar role={role} orgSlug={orgSlug} isMasterOrg={isMasterOrg} userName={name ?? session.user.email ?? "User"} />
      <SidebarInset>
        <div className="flex items-center gap-2 border-b border-border px-4 py-2 md:hidden">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5" />
          <span className="text-sm font-medium">MRS Reporting Platform</span>
        </div>
        <div className="flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
