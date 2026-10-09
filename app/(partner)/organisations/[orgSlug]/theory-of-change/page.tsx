import { notFound } from "next/navigation";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { ChartPanel } from "@/components/dashboard/chart-panel";
import { getOrgBySlug } from "@/data/selectors";
import { getToCProfile } from "@/data/narratives";

export default async function OrgTheoryOfChangePage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  const toc = getToCProfile(org.id);

  if (!toc?.applicable) {
    return (
      <div className="p-6">
        <ChartPanel title="Theory of Change Assessment">
          <p className="py-8 text-center text-sm text-muted-foreground">
            {org.name} does not have a documented Theory of Change for FY {org.reportingYear} — this section is only applicable to grantees that maintain one.
          </p>
        </ChartPanel>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-6">
      <ChartPanel title="Unintended Outcomes">
        {toc.unintendedOutcomes.length > 0 ? (
          <div className="divide-y divide-border">
            {toc.unintendedOutcomes.map((u) => (
              <div key={u.outcome} className="flex items-start gap-3 py-3">
                {u.sign === "Positive" ? (
                  <ThumbsUp className="mt-0.5 size-4 shrink-0 text-[#0ca30c]" />
                ) : (
                  <ThumbsDown className="mt-0.5 size-4 shrink-0 text-[#d03b3b]" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">{u.outcome}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">How we responded: {u.response}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">No unintended outcomes reported this cycle.</p>
        )}
      </ChartPanel>

      {toc.doDifferently && (
        <ChartPanel title="What Would Be Done Differently">
          <p className="text-sm leading-relaxed text-foreground/90">{toc.doDifferently}</p>
        </ChartPanel>
      )}

      {toc.keyLearning && (
        <ChartPanel title="Most Important Learning">
          <p className="text-sm leading-relaxed text-foreground/90">{toc.keyLearning}</p>
        </ChartPanel>
      )}
    </div>
  );
}
