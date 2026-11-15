import assert from "node:assert/strict";
import { test } from "node:test";
import { getPortfolioChartData, getOrgChartData } from "../lib/data/dashboard-charts";
import type { RealOrgSummary } from "../lib/data/organisations";

function summary(overrides: { thematicAreas?: string[]; a3Projects?: { status: string }[] } = {}): RealOrgSummary {
  return {
    org: {
      id: "org-1",
      slug: "org-1",
      name: "Org 1",
      logoInitials: "O1",
      thematicAreas: (overrides.thematicAreas ?? ["Education"]) as never,
      states: [],
      districts: [],
      orgType: "NGO",
      verified: true,
      orgStatus: "Ongoing",
      reportingYear: "2025-26",
      submissionStatus: "In Progress",
      grant: { cumulativeReceived: 0, cumulativeExpenditure: 0 },
      beneficiaries: { direct: 0, indirect: 0 },
      achievement: { outputPct: 0, outcomePct: 0 },
      outputRollup: { totalTargets: 0, achieved: 0 },
      outcomeRollup: { totalIndicators: 0, achieved: 0 },
      impactStatements: { observed: 0, emerging: 0 },
      programmeIds: [],
    } as never,
    submission: overrides.a3Projects
      ? ({ answers: { a3: { projects: overrides.a3Projects } } } as never)
      : null,
    override: null,
  };
}

test("getPortfolioChartData — organisationStatus is derived from real a3.projects, not the orphaned Programme table (real bug this round: Programme has no live write path, so this always read empty)", async () => {
  const summaries = [
    summary({ a3Projects: [{ status: "Completed" }, { status: "Completed" }] }), // all completed -> Completed bucket
    summary({ a3Projects: [{ status: "Ongoing" }, { status: "Completed" }] }), // mixed -> Ongoing bucket
    summary({ a3Projects: [] }), // no projects at all -> Ongoing bucket (unchanged prior behavior)
  ];
  const { organisationStatus } = await getPortfolioChartData(summaries);
  const completed = organisationStatus.find((d) => d.label === "Completed")?.value ?? 0;
  const ongoing = organisationStatus.find((d) => d.label === "Ongoing")?.value ?? 0;
  assert.equal(completed, 1);
  assert.equal(ongoing, 2);
});

test("getPortfolioChartData — programmesByTheme attributes an org's real project total to every theme it's tagged with", async () => {
  const summaries = [
    summary({ thematicAreas: ["Education", "Livelihoods"], a3Projects: [{ status: "Ongoing" }, { status: "Ongoing" }] }),
    summary({ thematicAreas: ["Education"], a3Projects: [{ status: "Completed" }] }),
  ];
  const { programmesByTheme } = await getPortfolioChartData(summaries);
  const education = programmesByTheme.find((d) => d.label === "Education")?.value ?? 0;
  const livelihoods = programmesByTheme.find((d) => d.label === "Livelihoods")?.value ?? 0;
  assert.equal(education, 3);
  assert.equal(livelihoods, 2);
});

test("getOrgChartData — sdgBreakdown aggregates multiple rows tagged with the same SDG number instead of one bar per row (real bug this round: two 'SDG 3' rows produced two separate value-1 bars)", () => {
  const s = summary();
  s.override = {
    financialLines: [],
    impactStatements: [],
    sdgAlignments: [
      { id: "1", organisationId: "org-1", sdgNumber: 3, relevantTarget: "", contribution: "" },
      { id: "2", organisationId: "org-1", sdgNumber: 3, relevantTarget: "", contribution: "" },
      { id: "3", organisationId: "org-1", sdgNumber: 5, relevantTarget: "", contribution: "" },
    ],
    sustainabilityMechanisms: [],
    risks: [],
  } as never;
  const charts = getOrgChartData(s);
  assert.deepEqual(
    charts?.sdgBreakdown.map((d) => [d.label, d.value]),
    [
      ["SDG 3", 2],
      ["SDG 5", 1],
    ]
  );
});
