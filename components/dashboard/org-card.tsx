import Link from "next/link";
import { BadgeCheck, FileEdit } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmissionStatusBadge } from "./status-badge";
import { formatCr, formatIndianNumber, formatPercent } from "@/lib/format";
import type { Organisation } from "@/types";

export function OrgCard({ org }: { org: Organisation }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30">
      <Link href={`/organisations/${org.slug}`} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{org.logoInitials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold leading-tight text-foreground">{org.name}</p>
            <p className="text-xs text-muted-foreground">{org.states.join(", ")}</p>
          </div>
        </div>
        {org.verified && <BadgeCheck className="size-4 shrink-0 text-[#0ca30c]" />}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {org.thematicAreas.map((t) => (
          <Badge key={t} variant="secondary" className="font-normal">
            {t}
          </Badge>
        ))}
        <SubmissionStatusBadge status={org.submissionStatus} />
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
        <div>
          <p className="text-sm font-semibold tabular-nums text-foreground">{org.programmeIds.length}</p>
          <p className="text-[10px] text-muted-foreground">Programmes</p>
        </div>
        <div>
          <p className="text-sm font-semibold tabular-nums text-foreground">{formatCr(org.grant.cumulativeReceived)}</p>
          <p className="text-[10px] text-muted-foreground">Received</p>
        </div>
        <div>
          <p className="text-sm font-semibold tabular-nums text-foreground">{formatPercent(org.achievement.outputPct)}</p>
          <p className="text-[10px] text-muted-foreground">Output Ach.</p>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">{formatIndianNumber(org.beneficiaries.direct + org.beneficiaries.indirect)} total beneficiaries</p>
      </Link>

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        render={<Link href={`/annual-report/${org.slug}`} />}
        nativeButton={false}
      >
        <FileEdit className="size-3.5" />
        {org.submissionStatus === "Submitted" ? "View Annual Report" : org.submissionStatus === "In Progress" ? "Continue Annual Report" : "Fill Annual Report"}
      </Button>
    </div>
  );
}
