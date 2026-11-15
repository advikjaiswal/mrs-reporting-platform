"use client";

import { useParams, notFound } from "next/navigation";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { Badge } from "@/components/ui/badge";
import { useLiveDataset } from "@/lib/use-live-dataset";
import { liveGetOrgBySlug } from "@/lib/live-selectors";
import { getAdditionalityProfile } from "@/data/narratives";

export default function OrgAdditionalityPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { dataset, ready } = useLiveDataset();
  const org = liveGetOrgBySlug(dataset, orgSlug);
  if (ready && !org) notFound();
  if (!org) return null;

  // getAdditionalityProfile is seed-only narrative data (data/narratives.ts) — no live/
  // localStorage equivalent (the mock form doesn't capture these fields into the
  // submission override). A custom org, or any org this profile was never authored for,
  // genuinely has nothing recorded here — that's an empty state, not a 404; the ORG
  // itself was found and is real.
  const profile = getAdditionalityProfile(org.id);
  if (!profile) {
    return (
      <div className="p-6">
        <ChartPanel title="Additionality">
          <p className="py-8 text-center text-sm text-muted-foreground">No additionality narrative recorded yet for {org.name}.</p>
        </ChartPanel>
      </div>
    );
  }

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
