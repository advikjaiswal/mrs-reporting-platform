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
import { createOrgUserAction, toggleOrgUserActiveAction, toggleOrgAdminAction } from "./actions";

/** User profile management #1 — organisation-scoped team management for a PARTNER_ORG
 *  user flagged isOrgAdmin. Never shows or touches another organisation's users. */
export default async function TeamPage() {
  const session = await requireSessionOrRedirect();
  if (session.user.role !== "PARTNER_ORG" || !session.user.isOrgAdmin || !session.user.organisationId) redirect("/app");

  const orgId = session.user.organisationId;
  const [org, users] = await Promise.all([
    prisma.organisation.findUnique({ where: { id: orgId }, select: { name: true } }),
    prisma.user.findMany({ where: { organisationId: orgId }, orderBy: { name: "asc" } }),
  ]);

  const boundCreate = createOrgUserAction.bind(null, orgId);

  return (
    <>
      <Topbar title="Team" subtitle={`Create and manage user accounts for ${org?.name ?? "your organisation"} — visible only to your own organisation.`} />
      <div className="space-y-5 p-6">
        <ChartPanel title="Add a team member">
          <form action={boundCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-1.5 pb-2 text-sm">
                <input type="checkbox" name="isOrgAdmin" className="size-3.5" />
                Can also manage team members
              </label>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button type="submit">Create user</Button>
            </div>
          </form>
        </ChartPanel>

        <ChartPanel title={`${users.length} team member${users.length === 1 ? "" : "s"}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Team Management</TableHead>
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
                    <form action={toggleOrgAdminAction.bind(null, orgId, u.id, !u.isOrgAdmin)}>
                      <button type="submit" disabled={u.id === session.user.id && u.isOrgAdmin}>
                        <Badge variant="outline" className={u.isOrgAdmin ? "cursor-pointer text-[#0ca30c]" : "cursor-pointer text-muted-foreground"}>
                          {u.isOrgAdmin ? "Admin" : "Member"}
                        </Badge>
                      </button>
                    </form>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.active ? "text-[#0ca30c]" : "text-muted-foreground"}>
                      {u.active ? "Active" : "Deactivated"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <form action={toggleOrgUserActiveAction.bind(null, orgId, u.id, !u.active)}>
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
