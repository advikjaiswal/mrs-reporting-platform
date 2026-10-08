import { notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getOrgBySlug, getSdgByOrg } from "@/data/selectors";
import { SDG_GOALS } from "@/types";

export default async function OrgSdgAlignmentPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const rows = getSdgByOrg(org.id);

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="SDG Alignment">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SDG Goal</TableHead>
              <TableHead>Relevant Target</TableHead>
              <TableHead>How Your Work Contributes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const goal = SDG_GOALS.find((g) => g.number === r.sdgNumber);
              return (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded text-[11px] font-semibold text-white" style={{ backgroundColor: goal?.color }}>
                        {r.sdgNumber}
                      </span>
                      <span className="font-medium">{goal?.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.relevantTarget}</TableCell>
                  <TableCell className="max-w-md">{r.contribution}</TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="py-6 text-center text-xs text-muted-foreground">
                  No SDGs recorded yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ChartPanel>
    </div>
  );
}
