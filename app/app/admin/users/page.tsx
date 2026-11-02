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
import { createUserAction, toggleUserActiveAction, verifyOrgAction } from "../actions";
import { ReportEmailCard } from "@/components/dashboard/report-email-card";
import { reportEmailRecipients } from "@/lib/email";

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
    prisma.organisation.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, verified: true, slug: true } }),
  ]);

  return (
    <>
      <Topbar title="Users" subtitle="Create accounts, assign roles, and verify organisations (PRD §4, §5)." />
      <div className="space-y-5 p-6">
        {isSuperAdmin && <ReportEmailCard configured={Boolean(process.env.RESEND_API_KEY)} recipients={reportEmailRecipients()} />}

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
                    {o.verified ? <Badge variant="outline" className="text-[#0ca30c]">Verified</Badge> : <Badge variant="outline" className="text-amber-600">Unverified</Badge>}
                  </TableCell>
                  <TableCell>
                    {!o.verified && (
                      <form action={verifyOrgAction.bind(null, o.id)}>
                        <Button size="sm" variant="outline" type="submit">
                          Verify
                        </Button>
                      </form>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>

        <ChartPanel title={`${users.length} users`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{ROLE_LABEL[u.role]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.organisation?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.active ? "text-[#0ca30c]" : "text-muted-foreground"}>
                      {u.active ? "Active" : "Deactivated"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <form action={toggleUserActiveAction.bind(null, u.id, !u.active)}>
                      <Button size="sm" variant="outline" type="submit" disabled={u.id === session.user.id}>
                        {u.active ? "Deactivate" : "Reactivate"}
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
