import Link from "next/link";
import { Topbar } from "@/components/shell/topbar";
import { SubmissionStatusBadge } from "@/components/dashboard/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatIndianNumber } from "@/lib/format";
import { requireSessionOrRedirect } from "@/lib/authz/session";
import { getScopedOrgSummaries } from "@/lib/data/organisations";

export default async function OrganisationsListPage() {
  const session = await requireSessionOrRedirect();
  const summaries = await getScopedOrgSummaries(session.user);

  return (
    <>
      <Topbar title="Organisations" subtitle="Every organisation visible within your access scope." />
      <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {summaries.map(({ org }) => (
          <Link key={org.id} href={`/app/organisations/${org.slug}`}>
            <Card className="h-full transition-colors hover:border-primary/50">
              <CardContent className="flex flex-col gap-3 pt-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{org.name}</div>
                    <div className="text-xs text-muted-foreground">{org.orgType}</div>
                  </div>
                  <SubmissionStatusBadge status={org.submissionStatus} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {org.thematicAreas.map((t) => (
                    <Badge key={t} variant="secondary" className="font-normal">
                      {t}
                    </Badge>
                  ))}
                  {org.verified ? (
                    <Badge variant="outline" className="font-normal text-[#0ca30c]">
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="font-normal text-amber-600">
                      Unverified
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {org.states.join(", ")} · {formatIndianNumber(org.beneficiaries.direct)} direct beneficiaries
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {summaries.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No organisations in your access scope.</p>}
      </div>
    </>
  );
}
