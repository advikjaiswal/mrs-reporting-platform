import { requireSessionOrThrow } from "@/lib/authz/session";
import { getScopedOrgSummaries } from "@/lib/data/organisations";
import { tierForGrant } from "@/lib/data/tier";
import { getSchemaVersionById, mcaCompletion, sectionCompletionSummary } from "@/lib/data/forms";
import { toCsv, csvResponse } from "@/lib/csv";
import { toXlsxBuffer, xlsxResponse } from "@/lib/xlsx-export";
import type { ThematicArea } from "@/types";

/**
 * The Analytics Summary CSV — checklist "Summary CSV" fix. The old default export here just
 * re-dumped the Submissions tab's own on-screen columns; this instead gives organisation-wise
 * completion status and section-wise progress, which is what the client asked for as
 * "additional analytical value" distinct from both the raw Submissions list and the
 * per-question wide-format Answers export. Honors the same theme/tier/orgs dashboard filters
 * so a download always matches exactly what's on screen.
 *
 * /review finding (deep-dive pass) — unlike its sibling (app/app/export/submissions/route.ts),
 * this never caught its own requireSessionOrThrow(), so an unauthenticated/deactivated request
 * fell through to a generic uncaught-exception 500 instead of a clean 401 — same gate, two
 * different (and in this one's case, wrong) outcomes for the identical failure. Matched to the
 * sibling route's handling.
 */
export async function GET(request: Request) {
  let session;
  try {
    session = await requireSessionOrThrow();
  } catch {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }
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

  const schemaCache = new Map<string, Awaited<ReturnType<typeof getSchemaVersionById>>>();
  async function schemaFor(id: string) {
    if (!schemaCache.has(id)) schemaCache.set(id, await getSchemaVersionById(id));
    return schemaCache.get(id);
  }

  const rows = await Promise.all(
    summaries.map(async ({ org, submission }) => {
      const grantTier = tierForGrant(org.grant.cumulativeReceived);
      let sections = { totalSections: 0, completedSections: 0, pct: 0 };
      let mca = { total: 0, filled: 0, pct: 0 };
      if (submission) {
        const schema = await schemaFor(submission.schemaVersionId);
        const answers = submission.answers as Record<string, Record<string, unknown>>;
        if (schema) {
          sections = sectionCompletionSummary(schema, answers, grantTier);
          mca = mcaCompletion(schema, answers, grantTier);
        }
      }
      return {
        name: org.name,
        orgType: org.orgType,
        thematicAreas: org.thematicAreas.join("; "),
        tier: grantTier,
        submissionStatus: org.submissionStatus,
        sectionsCompleted: `${sections.completedSections} / ${sections.totalSections}`,
        completionPct: sections.pct,
        mcaCompletionPct: mca.pct,
        grantReceivedCr: (org.grant.cumulativeReceived / 1_00_00_000).toFixed(2),
        expenditureCr: (org.grant.cumulativeExpenditure / 1_00_00_000).toFixed(2),
        directBeneficiaries: org.beneficiaries.direct,
        indirectBeneficiaries: org.beneficiaries.indirect,
        outputAchievementPct: org.achievement.outputPct,
        outcomeAchievementPct: org.achievement.outcomePct,
      };
    })
  );

  const columns = [
    { key: "name", label: "Organisation" },
    { key: "orgType", label: "Type" },
    { key: "thematicAreas", label: "Thematic Area(s)" },
    { key: "tier", label: "Grantee Tier" },
    { key: "submissionStatus", label: "Submission Status" },
    { key: "sectionsCompleted", label: "Sections Completed" },
    { key: "completionPct", label: "Completion %" },
    { key: "mcaCompletionPct", label: "MCA-Mandatory Fields Completion %" },
    { key: "grantReceivedCr", label: "Grant Received (Cr)" },
    { key: "expenditureCr", label: "Expenditure (Cr)" },
    { key: "directBeneficiaries", label: "Direct Beneficiaries" },
    { key: "indirectBeneficiaries", label: "Indirect Beneficiaries" },
    { key: "outputAchievementPct", label: "Output Achievement %" },
    { key: "outcomeAchievementPct", label: "Outcome Achievement %" },
  ];
  const today = new Date().toISOString().slice(0, 10);

  // Review item #9 — CSV and XLSX.
  if (params.get("format") === "xlsx") {
    return xlsxResponse(`analytics-summary-${today}.xlsx`, await toXlsxBuffer(rows, columns, "Analytics Summary"));
  }
  return csvResponse(`analytics-summary-${today}.csv`, toCsv(rows, columns));
}
