import type { FormGuidanceEntry } from "@/types";

/**
 * Guidance-panel copy, adapted from Rainmatter Foundation's real Minimum
 * Reporting Standard guidance notes (section-by-section filling
 * instructions, quality-check rules, and the "qualitative work" and
 * "additionality" guidance used across the MRS family of forms) rather
 * than placeholder text.
 */
export const formGuidance: FormGuidanceEntry[] = [
  {
    sectionId: "a1",
    whatToInclude: [
      "Complete directly from the grant agreement and official registration records.",
      "Reconcile financial fields here with the figures in Section A2 — they should match.",
      "State project status and external-audit status truthfully, even if incomplete.",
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
      "State the amount and proposed treatment for any unspent funds.",
    ],
    whatNotToInclude: ["Entering rounded or inconsistent financial figures without explanation.", "Double-counting receipts already reported in a prior quarter's submission."],
    requiredEvidence: ["Fund Utilisation Certificate", "Audit documents / financial statements"],
    definitions: [
      { term: "Closing / unspent balance", definition: "Total receipts minus total expenditure for the reporting year." },
    ],
  },
  {
    sectionId: "a3",
    whatToInclude: [
      "Add one row per output indicator per project/intervention — use one row per project if there are multiple.",
      "Disaggregate beneficiary data where available (e.g. women/men, age, geography).",
      "Explain any gap between target and actual in the Remarks column.",
    ],
    whatNotToInclude: ["Converting an activity into an outcome — this section is for what was delivered, not what changed as a result."],
  },
  {
    sectionId: "a4",
    whatToInclude: [
      "Outcomes: report changes resulting from activities — knowledge, behaviour, practices, access, income, or ecological condition — against baseline and target.",
      "Impact: distinguish 'anticipated' impact (not yet observed, with rationale) from 'observed' impact (with evidence). Categorise by level: Community, District, State/National, or Policy.",
      "Use real baseline data where collected; otherwise mark the baseline as not available rather than estimating without basis.",
    ],
    whatNotToInclude: ["Reporting an anticipated impact as though it were already achieved.", "Over-claiming sole causation — contribution is enough; sole causation is not required."],
    requiredEvidence: ["Beneficiary surveys, interviews, FGDs, or case studies", "Before/after or baseline/endline data where available"],
  },
  {
    sectionId: "a5",
    whatToInclude: [
      "Only applicable where a documented Theory of Change exists for the project.",
      "Report both positive and negative unintended outcomes candidly.",
      "Link learning to actual programme decisions, not just general reflection.",
    ],
    wordLimit: 150,
  },
  {
    sectionId: "a6",
    whatToInclude: [
      "Tick every sustainability mechanism that genuinely applies and describe it specifically per project.",
      "For scaling, state the geography, target audience size, timing, and any design changes a wider rollout would need.",
      "Rate each risk's likelihood of recurrence honestly — this is used to understand delivery risk, not to penalise.",
    ],
    whatNotToInclude: ["Listing a sustainability mechanism as applicable without a description of how it is actually functioning."],
  },
  {
    sectionId: "a7",
    whatToInclude: [
      "Be specific about the scale, speed, quality, or reach the grant enabled — avoid generic statements.",
      "Disclose parallel government or donor activity in the same geography and explain how your work differed or complemented it.",
      "Ask: would this have happened at the same scale, speed or quality without the grant? If no, the additionality claim is strong.",
    ],
    wordLimit: 150,
  },
  {
    sectionId: "a8",
    whatToInclude: [
      "List only SDGs genuinely addressed by the work, each with a one-line explanation of contribution.",
      "A project may align with multiple SDGs — add one row per SDG.",
    ],
    whatNotToInclude: ["Listing an SDG with no clear, specific connection to the project's activities."],
  },
  {
    sectionId: "a9",
    whatToInclude: [
      "These fields feed directly into Rainmatter's CSR-2 and Board CSR reporting — accuracy matters more here than almost anywhere else in the form.",
      "Direct beneficiaries are people who directly receive, participate in, or experience the intervention; indirect beneficiaries benefit through wider effects.",
      "State impact-assessment status truthfully per MCA Rule 8(3) — 'Not applicable' is a valid answer below the ₹1 Cr threshold.",
    ],
    requiredEvidence: ["Impact assessment report, where applicable"],
  },
  {
    sectionId: "a10",
    whatToInclude: [
      "Cover five things in order: what you set out to do, what you actually did, what changed, what you learned, and what comes next.",
      "Write for a general audience — this narrative may be shared publicly as part of Rainmatter's annual review.",
    ],
    whatNotToInclude: ["Repeating the structured data from earlier sections verbatim — this is the narrative behind the numbers, not a restatement of them."],
    wordLimit: 500,
  },
];

export function getGuidanceForSection(sectionId: string): FormGuidanceEntry | undefined {
  return formGuidance.find((g) => g.sectionId === sectionId && !g.fieldId);
}
