import type { FormGuidanceEntry } from "@/types";

/**
 * Guidance-panel copy, adapted from Rainmatter Foundation's real Minimum
 * Reporting Standard guidance notes (section-by-section filling
 * instructions, quality-check rules, and the "qualitative work" and
 * "additionality" guidance used across the MRS family of forms) rather
 * than placeholder text. Mirrors the 14-section structure in
 * `form-sections.ts` — see that file's header comment for how the merged
 * Q/H/A package maps to these sections.
 */
export const formGuidance: FormGuidanceEntry[] = [
  {
    sectionId: "a1",
    whatToInclude: [
      "Complete directly from the grant agreement and official registration records.",
      "Reconcile financial fields here with the figures in Section A2 — they should match.",
      "State project status and external-audit status truthfully, even if incomplete.",
      "List every distinct project or intervention under this grant as its own row — GPS and GIS link help Rainmatter's geographic rollup but are not mandatory.",
    ],
    whatNotToInclude: ["Do not mix this year's figures with other years unless a field explicitly asks for cumulative data."],
    requiredEvidence: ["Grant agreement", "External audit report (if applicable)"],
  },
  {
    sectionId: "a2",
    whatToInclude: [
      "Budget = the approved budget. Actual = expenditure actually incurred this year.",
      "Disaggregate expenditure by the 8 standard categories; add a note if a category needs splitting further.",
      "Overheads are capped at 5% of the grant per the grant agreement.",
      "Unspent funds: Rule 7(3) requires you to declare the amount and proposed treatment. Ongoing projects carry forward with approval or return to Rainmatter; completed projects return to Rainmatter or transfer to a Schedule VII Fund.",
      "List every other funder supporting this project this year — this feeds the additionality assessment in Section A8.",
    ],
    whatNotToInclude: ["Entering rounded or inconsistent financial figures without explanation.", "Double-counting receipts already reported in a prior quarter's submission.", "Waiting until 30 April to flag anticipated unspent funds — Rainmatter should be notified by 1 March at the latest."],
    requiredEvidence: ["Fund Utilisation Certificate (CA-certified, required for grants > ₹25L)", "Audit documents / financial statements"],
    definitions: [
      { term: "Closing / unspent balance", definition: "Total receipts minus total expenditure for the reporting year." },
      { term: "Unspent funds", definition: "Funds received but not yet incurred as legitimate project expenditure. Committed/contracted but not yet invoiced does not count as spent." },
    ],
  },
  {
    sectionId: "a3",
    whatToInclude: [
      "Add one row per output indicator per project/intervention — use one row per project if there are multiple.",
      "Select standard indicators from the Metric Menu where they apply (at least 2 per thematic area); add custom indicators for organisation-specific work.",
      "Disaggregate beneficiary data where available (e.g. women/men, age, geography).",
      "Explain any gap between target and actual in the Remarks column.",
    ],
    whatNotToInclude: ["Converting an activity into an outcome — this section is for what was delivered, not what changed as a result.", "Projecting figures — report actuals only."],
    definitions: [
      { term: "Output", definition: "What you produced or delivered directly through project activities — e.g. people trained, hectares restored, wells built." },
      { term: "% Achievement", definition: "Annual actual divided by annual target, calculated automatically once both are entered." },
      { term: "Standard (S) vs Custom (C) indicator", definition: "Standard indicators enable cross-portfolio comparison across Rainmatter's grantees; custom indicators are organisation- or project-specific." },
    ],
  },
  {
    sectionId: "a4",
    whatToInclude: [
      "Outcomes: report changes resulting from activities — knowledge, behaviour, practices, access, income, or ecological condition — against baseline and target.",
      "Impact: distinguish 'anticipated' impact (not yet observed, with rationale) from 'observed' impact (with evidence). Categorise by level: Community, District, State/National, or Policy.",
      "Use real baseline data where collected; otherwise mark the baseline as not available rather than estimating without basis.",
      "For qualitative or hard-to-count work (policy, research, narrative/media), use a contribution narrative instead of forcing a number: describe the activity, the change observed, your contribution to it, and cite external evidence.",
    ],
    whatNotToInclude: ["Reporting an anticipated impact as though it were already achieved.", "Over-claiming sole causation — contribution is enough; sole causation is not required."],
    requiredEvidence: ["Beneficiary surveys, interviews, FGDs, or case studies", "Before/after or baseline/endline data where available"],
    definitions: [
      { term: "Outcome", definition: "A change resulting from your activities — in knowledge, behaviour, practice, access, income, or ecological condition — not the activity itself." },
      { term: "Baseline", definition: "The value of an indicator before the intervention began, used to measure change. Record 'not available' honestly rather than estimating without basis." },
      { term: "Impact", definition: "Longer-term, broader change at community, district, state/national, or policy level, typically on a 3–5 year horizon." },
    ],
  },
  {
    sectionId: "a5",
    whatToInclude: [
      "These three questions are the MCA's Relevance, Effectiveness, and Efficiency impact-assessment dimensions (Rule 8(3)) — together with Sustainability (Section A7) and Additionality (Section A8), they cover all five.",
      "Efficiency: include a cost-per-beneficiary figure if you can calculate one from Section A2's expenditure and Section A3's beneficiary counts.",
      "Relevance: ground this in what the community or ecosystem actually needed, not just what the project delivered.",
    ],
  },
  {
    sectionId: "a6",
    whatToInclude: [
      "Only applicable where a documented Theory of Change exists for the project.",
      "Report both positive and negative unintended outcomes candidly.",
      "Link learning to actual programme decisions, not just general reflection.",
    ],
  },
  {
    sectionId: "a7",
    whatToInclude: [
      "This is the MCA's Sustainability dimension (Rule 8(3)) — will the change persist after the grant ends?",
      "Tick every sustainability mechanism that genuinely applies and describe it specifically per project.",
      "For scaling, state the geography, target audience size, timing, and any design changes a wider rollout would need.",
      "Risk register: rate each risk's likelihood AND impact honestly (Low/Medium/High each) — this is used to understand delivery risk, not to penalise.",
    ],
    whatNotToInclude: ["Listing a sustainability mechanism as applicable without a description of how it is actually functioning."],
  },
  {
    sectionId: "a8",
    whatToInclude: [
      "This is the MCA's Additionality dimension (Rule 8(3)) — what would NOT have happened without this funding?",
      "Be specific about the scale, speed, quality, or reach the grant enabled — avoid generic statements.",
      "Disclose parallel government or donor activity in the same geography and explain how your work differed or complemented it.",
      "Ask: would this have happened at the same scale, speed or quality without the grant? If no, the additionality claim is strong.",
    ],
  },
  {
    sectionId: "a9",
    whatToInclude: [
      "List every significant challenge encountered this year, however it was resolved.",
      "Rate impact level honestly — Minor/Moderate/Significant — this is a delivery-risk signal, not a performance score.",
      "Describe the specific action taken or planned, not just the intention to address it.",
    ],
  },
  {
    sectionId: "a10",
    whatToInclude: [
      "Material deviations (scope, geography, budget head, timeline, or personnel) require written Rainmatter approval BEFORE implementation — flag early. Rainmatter is a partner, not an auditor.",
      "Leave this section empty only if there were genuinely no deviations from the original project plan this year.",
    ],
    requiredEvidence: ["Written Rainmatter approval for any material deviation, where applicable"],
  },
  {
    sectionId: "a11",
    whatToInclude: [
      "Capture feedback from every source that engaged with the project this year — community members, local government, partner organisations, and other funders.",
      "Be candid about community concerns or tensions; this is read as a sign of genuine community engagement, not a red flag by default.",
    ],
  },
  {
    sectionId: "a12",
    whatToInclude: [
      "Rainmatter often funds multiple organisations in the same landscape, network, or policy ecosystem — this section helps surface those connections.",
      "Keep the key-learning note short and specific enough to be useful to another grantee working in a similar space.",
    ],
  },
  {
    sectionId: "a13",
    whatToInclude: [
      "List only SDGs genuinely addressed by the work, each with a one-line explanation of contribution.",
      "A project may align with multiple SDGs — add one row per SDG.",
    ],
    whatNotToInclude: ["Listing an SDG with no clear, specific connection to the project's activities."],
  },
  {
    sectionId: "a14",
    whatToInclude: [
      "These fields feed directly into Rainmatter's CSR-2 and Board CSR reporting — accuracy matters more here than almost anywhere else in the form.",
      "Direct beneficiaries are people who directly receive, participate in, or experience the intervention; indirect beneficiaries benefit through wider effects.",
      "State impact-assessment status truthfully per MCA Rule 8(3) — 'Not applicable' is a valid answer below the ₹1 Cr threshold.",
    ],
    requiredEvidence: ["Impact assessment report, where applicable"],
  },
];

export function getGuidanceForSection(sectionId: string): FormGuidanceEntry | undefined {
  return formGuidance.find((g) => g.sectionId === sectionId && !g.fieldId);
}
