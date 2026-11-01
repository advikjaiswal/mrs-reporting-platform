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
import { createUserAction, toggleUserActiveAction, toggleUserOrgAdminAction, verifyOrgAction } from "../actions";
import { THEMATIC_TO_DISPLAY } from "@/lib/data/thematic";
import { ReportEmailCard } from "@/components/dashboard/report-email-card";
import { reportEmailRecipients } from "@/lib/email";

const THEMATIC_OPTIONS: { value: keyof typeof THEMATIC_TO_DISPLAY; label: string }[] = [
  { value: "CONSERVATION_RESTORATION", label: "Conservation & Restoration" },
  { value: "LIVELIHOODS", label: "Livelihoods" },
  { value: "EDUCATION", label: "Education" },
  { value: "POLICY_RESEARCH", label: "Policy & Research" },
  { value: "OTHER", label: "Other" },
];

export default async function UsersAdminPage() {
  const session = await requireSessionOrRedirect();
  if (session.user.role !== "SUPER_ADMIN") redirect("/app");

  const [users, orgs] = await Promise.all([
    prisma.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], include: { organisation: { select: { name: true, slug: true } } } }),
    prisma.organisation.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, verified: true, slug: true } }),
  ]);

  return (
    <>
      <Topbar title="Users" subtitle="Create accounts, assign roles, and verify organisations (PRD §4, §5)." />
      <div className="space-y-5 p-6">
        <ReportEmailCard configured={Boolean(process.env.RESEND_API_KEY)} recipients={reportEmailRecipients()} />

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
              <select id="role" name="role" required className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs">
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="VIC_ADMIN">VIC Admin</option>
                <option value="ZBL">ZBL</option>
                <option value="RMF">RMF</option>
                <option value="PARTNER_ORG">Partner Organisation</option>
              </select>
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
            <div className="flex flex-col gap-1.5">
              <Label>Thematic areas (VIC Admin only)</Label>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1.5">
                {THEMATIC_OPTIONS.map((t) => (
                  <label key={t.value} className="flex items-center gap-1.5 text-xs">
                    <input type="checkbox" name="thematicAreas" value={t.value} className="size-3.5" />
                    {t.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-1.5 pb-2 text-sm">
                <input type="checkbox" name="isOrgAdmin" className="size-3.5" />
                Org Admin (Partner Org only — can manage their org&apos;s own users)
              </label>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit">Create user</Button>
            </div>
          </form>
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
                <TableHead>Organisation / Thematic Scope</TableHead>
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
                  <TableCell className="text-muted-foreground">
                    {u.organisation?.name ?? (u.thematicAreas.length > 0 ? u.thematicAreas.map((t) => THEMATIC_TO_DISPLAY[t]).join(", ") : "—")}
                    {u.role === "PARTNER_ORG" && u.isOrgAdmin && (
                      <Badge variant="outline" className="ml-1.5 text-[10px] text-[#0ca30c]">
                        Org Admin
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.active ? "text-[#0ca30c]" : "text-muted-foreground"}>
                      {u.active ? "Active" : "Deactivated"}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-1.5 whitespace-nowrap">
                    {u.role === "PARTNER_ORG" && (
                      <form action={toggleUserOrgAdminAction.bind(null, u.id, !u.isOrgAdmin)} className="inline">
                        <Button size="sm" variant="outline" type="submit">
                          {u.isOrgAdmin ? "Revoke Org Admin" : "Make Org Admin"}
                        </Button>
                      </form>
                    )}
                    <form action={toggleUserActiveAction.bind(null, u.id, !u.active)} className="inline">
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
