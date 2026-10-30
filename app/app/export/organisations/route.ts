import { requireSessionOrThrow } from "@/lib/authz/session";
import { getScopedOrgSummaries } from "@/lib/data/organisations";
import { tierForGrant } from "@/lib/data/tier";
import { toCsv, csvResponse } from "@/lib/csv";
import type { ThematicArea } from "@/types";

/**
 * Honors the same theme/tier/orgs filters as the Portfolio dashboard (checklist §6 follow-up:
 * "compile the data from one or more organisations and be able to download the same for
 * further analysis") — a download from a filtered dashboard view matches exactly what's on screen.
 */
export async function GET(request: Request) {
  const session = await requireSessionOrThrow();
  const params = new URL(request.url).searchParams;
  const theme = params.get("theme");
  const tier = params.get("tier");
  const orgsParam = params.get("orgs");
  const selectedSlugs = orgsParam ? new Set(orgsParam.split(",")) : null;

  const allSummaries = await getScopedOrgSummaries(session.user);
  const summaries = allSummaries.filter(
    (s) =>
      (!theme || s.org.thematicAreas.includes(theme as ThematicArea)) &&
      (!tier || tierForGrant(s.org.grant.cumulativeReceived) === tier) &&
      (!selectedSlugs || selectedSlugs.has(s.org.slug))
  );

  const csv = toCsv(
    summaries.map(({ org }) => ({
      name: org.name,
      orgType: org.orgType,
      thematicAreas: org.thematicAreas.join("; "),
      states: org.states.join("; "),
      submissionStatus: org.submissionStatus,
      grantReceivedCr: (org.grant.cumulativeReceived / 1_00_00_000).toFixed(2),
      expenditureCr: (org.grant.cumulativeExpenditure / 1_00_00_000).toFixed(2),
      directBeneficiaries: org.beneficiaries.direct,
      indirectBeneficiaries: org.beneficiaries.indirect,
      outputAchievementPct: org.achievement.outputPct,
      outcomeAchievementPct: org.achievement.outcomePct,
    })),
    [
      { key: "name", label: "Organisation" },
      { key: "orgType", label: "Type" },
      { key: "thematicAreas", label: "Thematic Area(s)" },
      { key: "states", label: "States" },
      { key: "submissionStatus", label: "Submission Status" },
      { key: "grantReceivedCr", label: "Grant Received (Cr)" },
      { key: "expenditureCr", label: "Expenditure (Cr)" },
      { key: "directBeneficiaries", label: "Direct Beneficiaries" },
      { key: "indirectBeneficiaries", label: "Indirect Beneficiaries" },
      { key: "outputAchievementPct", label: "Output Achievement %" },
      { key: "outcomeAchievementPct", label: "Outcome Achievement %" },
    ]
  );

  return csvResponse(`organisations-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}
