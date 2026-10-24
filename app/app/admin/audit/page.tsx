import { redirect } from "next/navigation";
import { Topbar } from "@/components/shell/topbar";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { prisma } from "@/lib/db/client";

export default async function AuditLogPage() {
  const session = await requireSessionOrRedirect();
  if (session.user.role !== "SUPER_ADMIN") redirect("/app");

  const logs = await prisma.auditLog.findMany({
    orderBy: { occurredAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true, email: true } }, organisation: { select: { name: true } } },
  });

  return (
    <>
      <Topbar title="Audit Log" subtitle="Every significant user and data action (PRD §13) — append-only, immutable to ordinary users." />
      <div className="p-6">
        <ChartPanel title={`Last ${logs.length} events`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Organisation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{l.occurredAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
                  <TableCell>
                    <div className="font-medium">{l.actor.name}</div>
                    <div className="text-xs text-muted-foreground">{l.actor.email}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[11px] font-normal">
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {l.entityType} · {l.entityId.slice(0, 8)}…
                  </TableCell>
                  <TableCell className="text-muted-foreground">{l.organisation?.name ?? "—"}</TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    No audited actions yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ChartPanel>
      </div>
    </>
  );
}
