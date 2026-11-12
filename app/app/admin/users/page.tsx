import { redirect } from "next/navigation";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";
import { ROLE_LABEL } from "@/components/shell/real-nav-config";
import { createUserAction, createOrganisationAction, toggleUserActiveAction, deleteUserAction, deleteOrganisationAction, verifyOrgAction } from "../actions";
import { ReportEmailCard } from "@/components/dashboard/report-email-card";
import { reportEmailRecipients } from "@/lib/email";
import { ConfirmSubmitButton } from "../forms/confirm-submit-button";
import { EditableEmailCell } from "./editable-email-cell";
import { SendResetLinkButton } from "./send-reset-link-button";
import { RejectOrgButton } from "./reject-org-button";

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
    prisma.organisation.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, verificationStatus: true, rejectionReason: true, slug: true } }),
  ]);

  return (
    <>
      <Topbar title="Users" subtitle="Create accounts, assign roles, and verify organisations (PRD §4, §5)." />
      <div className="space-y-5 p-6">
        {isSuperAdmin && <ReportEmailCard configured={Boolean(process.env.RESEND_API_KEY)} recipients={reportEmailRecipients()} />}

        <ChartPanel title="Add an organisation" description="New organisations appear in the dropdown below right away — no database script needed.">
          <form action={createOrganisationAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="orgName">Organisation name</Label>
              <Input id="orgName" name="name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="orgType">Organisation type</Label>
              <Input id="orgType" name="orgType" placeholder="e.g. NGO, Trust" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contactEmail">Contact email (optional)</Label>
              <Input id="contactEmail" name="contactEmail" type="email" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contactPhone">Contact phone</Label>
              <Input id="contactPhone" name="contactPhone" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1.5">
              <Label htmlFor="states">States (comma-separated)</Label>
              <Input id="states" name="states" placeholder="e.g. Maharashtra, Karnataka" />
            </div>
            <div className="flex items-end">
              <Button type="submit">Add organisation</Button>
            </div>
          </form>
        </ChartPanel>

        <ChartPanel title="Add a user">
          <form action={createUserAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Temporary password</Label>
              <Input id="password" name="password" type="text" required minLength={8} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role">Role</Label>
              {isSuperAdmin ? (
                <select id="role" name="role" required className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
                  <option value="SUPER_ADMIN">Super Admin</option>
                  <option value="VIC_ADMIN">Admin</option>
                  <option value="ZBL">ZBL</option>
                  <option value="RMF">RMF</option>
                  <option value="PARTNER_ORG">Partner Organisation</option>
                </select>
              ) : (
                <>
                  <input type="hidden" name="role" value="PARTNER_ORG" />
                  <Input value="Partner Organisation" disabled className="text-muted-foreground" />
                </>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="organisationId">Organisation (Partner Org only)</Label>
              <select id="organisationId" name="organisationId" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
                <option value="">—</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit">Create user</Button>
            </div>
          </form>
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

        <ChartPanel title="Organisations — verification status">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {orgs.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{o.name}</TableCell>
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
                    <div className="flex items-center gap-2">
                      {o.verificationStatus !== "VERIFIED" && (
                        <form action={verifyOrgAction.bind(null, o.id)}>
                          <Button size="sm" variant="outline" type="submit">
                            Verify
                          </Button>
                        </form>
                      )}
                      {o.verificationStatus === "PENDING" && <RejectOrgButton orgId={o.id} orgName={o.name} />}
                      {isSuperAdmin && (
                        <form action={deleteOrganisationAction.bind(null, o.id)}>
                          <ConfirmSubmitButton
                            type="submit"
                            size="sm"
                            variant="destructive"
                            confirmText={`Permanently delete "${o.name}" and every user, submission, and document under it? This can't be undone.`}
                          >
                            Delete
                          </ConfirmSubmitButton>
                        </form>
                      )}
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
                                <form action={toggleUserActiveAction.bind(null, u.id, !u.active)}>
                                  <Button size="sm" variant="outline" type="submit" disabled={u.id === session.user.id}>
                                    {u.active ? "Deactivate" : "Reactivate"}
                                  </Button>
                                </form>
                                <form action={deleteUserAction.bind(null, u.id, false)}>
                                  <ConfirmSubmitButton
                                    type="submit"
                                    size="sm"
                                    variant="destructive"
                                    disabled={u.id === session.user.id}
                                    confirmText={`Permanently delete ${u.name}'s account? This can't be undone. If this account has any login history or uploaded documents, the deletion will be refused so that history isn't lost — deactivate it instead in that case.`}
                                  >
                                    Delete
                                  </ConfirmSubmitButton>
                                </form>
                                {isSuperAdmin && (
                                  <form action={deleteUserAction.bind(null, u.id, true)}>
                                    <ConfirmSubmitButton
                                      type="submit"
                                      size="sm"
                                      variant="destructive"
                                      disabled={u.id === session.user.id}
                                      confirmText={`Force-delete ${u.name}'s account? This permanently erases their audit history and uploaded documents too, not just the account. Only do this for test/garbage data — use it to clean up an account the normal Delete refuses.`}
                                    >
                                      Force delete
                                    </ConfirmSubmitButton>
                                  </form>
                                )}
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
