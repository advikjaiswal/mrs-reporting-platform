import { requireSessionOrThrow } from "@/lib/authz/session";
import { getScopedOrgSummaries } from "@/lib/data/organisations";
import { toCsv, csvResponse } from "@/lib/csv";

export async function GET() {
  const session = await requireSessionOrThrow();
  const summaries = await getScopedOrgSummaries(session.user);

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
