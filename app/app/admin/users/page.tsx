import { redirect } from "next/navigation";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";
import { ROLE_LABEL } from "@/components/shell/real-nav-config";
import { ReportEmailCard } from "@/components/dashboard/report-email-card";
import { reportEmailRecipients } from "@/lib/email";
import { EditableEmailCell } from "./editable-email-cell";
import { SendResetLinkButton } from "./send-reset-link-button";
import { RejectOrgButton } from "./reject-org-button";
import { VerifyOrgButton } from "./verify-org-button";
import { DeleteOrgButton } from "./delete-org-button";
import { EditOrgCell } from "./edit-org-cell";
import { ToggleActiveButton } from "./toggle-active-button";
import { DeleteUserButton } from "./delete-user-button";
import { AddOrganisationForm } from "./add-organisation-form";
import { AddUserForm } from "./add-user-form";

/** Review item #7 — "change it to admin and super admin only": VIC_ADMIN ("Admin") and
 *  SUPER_ADMIN manage accounts; Partner Org never does, regardless of any flag. */
export default async function UsersAdminPage() {
  const session = await requireSessionOrRedirect();
  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isAdmin = session.user.role === "VIC_ADMIN";
  if (!isSuperAdmin && !isAdmin) redirect("/app");

  // Review item #2 removed thematic scoping, so an Admin (VIC_ADMIN) sees every organisation —
  // but is still restricted to managing grantee (PARTNER_ORG) accounts here, not other staff.
  const userWhere = isAdmin ? { role: "PARTNER_ORG" as const } : {};

  const [users, orgs] = await Promise.all([
    prisma.user.findMany({ where: userWhere, orderBy: [{ role: "asc" }, { name: "asc" }], include: { organisation: { select: { name: true, slug: true } } } }),
    prisma.organisation.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        orgType: true,
        contactEmail: true,
        contactPhone: true,
        states: true,
        verificationStatus: true,
        rejectionReason: true,
        slug: true,
        parentOrganisationId: true,
        parentOrganisation: { select: { name: true } },
        _count: { select: { childOrganisations: true } },
      },
    }),
  ]);

  return (
    <>
      <Topbar title="Users" subtitle="Create accounts, assign roles, and verify organisations (PRD §4, §5)." />
      <div className="space-y-5 p-6">
        {isSuperAdmin && <ReportEmailCard configured={Boolean(process.env.RESEND_API_KEY)} recipients={reportEmailRecipients()} />}

        <ChartPanel title="Add an organisation" description="New organisations appear in the dropdown below right away — no database script needed.">
          <AddOrganisationForm orgs={orgs.map((o) => ({ id: o.id, name: o.name }))} />
        </ChartPanel>

        <ChartPanel title="Add a user">
          <AddUserForm isSuperAdmin={isSuperAdmin} orgs={orgs} />
        </ChartPanel>

        <ChartPanel title="Account credentials" description="Temporary passwords clear automatically the first time that person logs in.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Temporary Password</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.organisation?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {u.tempPassword ?? <span className="text-muted-foreground italic">— (already used)</span>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{u.createdAt.toLocaleDateString("en-IN")}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.active ? "text-[#0ca30c]" : "text-muted-foreground"}>
                      {u.active ? "Live" : "Access revoked"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                    No accounts yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel
          title="Organisations"
          description="Click a name to edit its profile. Rejected or deleted organisations never appear in the sign-up lookup."
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Reports to</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {orgs.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <EditOrgCell
                      orgId={o.id}
                      org={{ name: o.name, orgType: o.orgType, contactEmail: o.contactEmail, contactPhone: o.contactPhone, states: o.states, parentOrganisationId: o.parentOrganisationId }}
                      otherOrgs={orgs.filter((other) => other.id !== o.id).map((other) => ({ id: other.id, name: other.name }))}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {o.parentOrganisation ? (
                      o.parentOrganisation.name
                    ) : o._count.childOrganisations > 0 ? (
                      <Badge variant="outline" className="text-[#0ca30c]">
                        VIC (master — {o._count.childOrganisations} partner{o._count.childOrganisations === 1 ? "" : "s"})
                      </Badge>
                    ) : (
                      "VIC (direct grantee)"
                    )}
                  </TableCell>
                  <TableCell>
                    {o.verificationStatus === "VERIFIED" && <Badge variant="outline" className="text-[#0ca30c]">Verified</Badge>}
                    {o.verificationStatus === "PENDING" && <Badge variant="outline" className="text-amber-600">Pending</Badge>}
                    {o.verificationStatus === "REJECTED" && (
                      <div className="flex flex-col gap-0.5">
                        <Badge variant="outline" className="text-destructive w-fit">Rejected</Badge>
                        {o.rejectionReason && <span className="text-[11px] text-muted-foreground">{o.rejectionReason}</span>}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.verificationStatus !== "VERIFIED" && <VerifyOrgButton orgId={o.id} />}
                      {o.verificationStatus === "PENDING" && <RejectOrgButton orgId={o.id} orgName={o.name} />}
                      <DeleteOrgButton orgId={o.id} orgName={o.name} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>

        {(() => {
          // Client follow-up — "it is important to understand who has access from each
          // organisation" and "even after the user reset their password, we need to be able
          // to see their profile under their respective organisation." Grouping by
          // organisation (instead of one flat list) makes "who currently has access from
          // this org" scannable at a glance; deactivated users stay listed here (never
          // hidden), so a reset or revocation never makes someone disappear from their org.
          const groups = new Map<string, { label: string; users: typeof users }>();
          for (const u of users) {
            const key = u.organisation?.slug ?? "__platform__";
            const label = u.organisation?.name ?? "VIC / Platform staff";
            if (!groups.has(key)) groups.set(key, { label, users: [] });
            groups.get(key)!.users.push(u);
          }
          const sortedGroups = [...groups.values()].sort((a, b) => (a.label === "VIC / Platform staff" ? 1 : b.label === "VIC / Platform staff" ? -1 : a.label.localeCompare(b.label)));

          return (
            <ChartPanel title={`${users.length} users, by organisation`}>
              <div className="space-y-5">
                {sortedGroups.map((group) => (
                  <div key={group.label}>
                    <h4 className="mb-1.5 text-xs font-semibold text-foreground">
                      {group.label} <span className="font-normal text-muted-foreground">({group.users.length})</span>
                    </h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {group.users.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell className="font-medium">{u.name}</TableCell>
                            <TableCell>
                              <EditableEmailCell userId={u.id} email={u.email} />
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{ROLE_LABEL[u.role]}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={u.active ? "text-[#0ca30c]" : "text-muted-foreground"}>
                                {u.active ? "Active" : "Deactivated"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-2">
                                <SendResetLinkButton userId={u.id} />
                                <ToggleActiveButton userId={u.id} active={u.active} disabled={u.id === session.user.id} />
                                <DeleteUserButton userId={u.id} userName={u.name} disabled={u.id === session.user.id} />
                                {isSuperAdmin && <DeleteUserButton userId={u.id} userName={u.name} force disabled={u.id === session.user.id} />}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ))}
              </div>
            </ChartPanel>
          );
        })()}
      </div>
    </>
  );
}
