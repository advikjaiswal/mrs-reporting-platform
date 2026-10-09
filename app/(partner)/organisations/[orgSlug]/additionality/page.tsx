import { notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Badge } from "@/components/ui/badge";
import { getOrgBySlug } from "@/data/selectors";
import { getAdditionalityProfile } from "@/data/narratives";

export default async function OrgAdditionalityPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const profile = getAdditionalityProfile(org.id);
  if (!profile) notFound();

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="What Would Not Have Happened Without This Grant">
        <p className="text-sm leading-relaxed text-foreground/90">{profile.whatWouldNotHappen}</p>
      </ChartPanel>

      <ChartPanel title="Why Rainmatter Funding Was Critical">
        <p className="text-sm leading-relaxed text-foreground/90">{profile.whyFundingCritical}</p>
      </ChartPanel>

      <ChartPanel title="Counterfactual Note">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Similar activities funded by government or other donors in this geography?</span>
          <Badge variant={profile.similarActivitiesFunded === "Yes" ? "secondary" : "outline"}>{profile.similarActivitiesFunded}</Badge>
        </div>
        {profile.howDiffered && <p className="mt-3 text-sm leading-relaxed text-foreground/90">{profile.howDiffered}</p>}
      </ChartPanel>
    </div>
  );
}
