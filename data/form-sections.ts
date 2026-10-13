import type { FormSection } from "@/types";

/**
 * Schema for the digital Annual Report form.
 *
 * The real Rainmatter Annual Report submission (due 30 April) is a merged
 * package: the Q4 Quarterly sections (Q1–Q8), the H2 Half-Yearly sections
 * (H1–H7), and the Annual-only sections (A1–A10) are all submitted together
 * as one filing — the source workbook's Annual Report sheet says so
 * explicitly ("This replaces Q4 and H2 submissions. Complete Q1–Q8 for Q4
 * period first, then add H1–H7, then A1–A10"). This schema is that merged,
 * de-duplicated package as a single 14-section digital form: one-time
 * identity fields (org type, FCRA/CSR registration, grant agreement
 * reference, bank details) stay in onboarding and are not re-asked here;
 * financial/metadata fields that are captured once a year are asked once
 * (not three times across Q/H/A); and every Q- and H-section topic that has
 * no Annual-sheet analogue — Challenges & Adaptive Management (Q5),
 * Deviations from Project Plan (Q7), Stakeholder & Community Feedback (H4),
 * and Collaboration & Knowledge Sharing (H6) — is promoted to its own
 * top-level section here rather than silently dropped. Funding Relevance is
 * similarly promoted from a sub-item of the Annual sheet's Outcomes section
 * (A4b–A4d: Effectiveness / Efficiency / Relevance, the three MCA Rule 8(3)
 * impact-assessment dimensions not already covered by Sustainability or
 * Additionality) into its own section.
 */
export const formSections: FormSection[] = [
  {
    id: "a1",
    order: 1,
    code: "A1",
    title: "Grant & Project Metadata",
    core: true,
    mcaMandatory: true,
    legalBasis: "MCA mandatory — required for CSR-2 (Rule 12, Companies CSR Policy Rules 2014)",
    fields: [
      { id: "grantYear", label: "Grant year for assessment", type: "text", required: true, mcaMandatory: true, helpText: "e.g. FY 2025–26" },
      { id: "yearNumber", label: "Year number (within a multi-year grant)", type: "text", required: true, helpText: "e.g. Year 2 of 3" },
      { id: "cumulativeGrantReceived", label: "Cumulative grant received (all years)", type: "currency", required: true, mcaMandatory: true },
      { id: "cumulativeExpenditure", label: "Cumulative expenditure (all years)", type: "currency", required: true, mcaMandatory: true },
      { id: "projectStatus", label: "Project status", type: "radio", required: true, mcaMandatory: true, options: ["Ongoing", "Completed this year", "Extended"] },
      { id: "completionDate", label: "Date of completion", type: "date", conditionalOn: { fieldId: "projectStatus", equals: "Completed this year" } },
      { id: "externalAuditStatus", label: "External audit completed this year?", type: "radio", required: true, options: ["Yes", "No", "Not required (< ₹25L)"] },
      { id: "auditDocument", label: "Audit document", type: "file", conditionalOn: { fieldId: "externalAuditStatus", equals: "Yes" } },
      {
        id: "projects",
        label: "Projects / Interventions this year",
        type: "repeatable",
        required: true,
        helpText: "One row per distinct project or intervention under this grant. GPS and GIS link are optional but recommended for geo-tagged reporting.",
        columns: [
          { id: "name", label: "Project / Intervention name", type: "text" },
          { id: "startDate", label: "Start date", type: "date" },
          { id: "endDate", label: "End date", type: "date" },
          { id: "state", label: "State", type: "text" },
          { id: "district", label: "District", type: "text" },
          { id: "localArea", label: "Local-area project? (Sec. 135(5))", type: "dropdown", options: ["Yes", "No"] },
          { id: "gpsLat", label: "GPS latitude", type: "number" },
          { id: "gpsLong", label: "GPS longitude", type: "number" },
          { id: "gisLink", label: "GIS map link", type: "text" },
          { id: "activities", label: "Key activities this year", type: "text" },
        ],
      },
    ],
  },
  {
    id: "a2",
    order: 2,
    code: "A2",
    title: "Annual Financial Statement",
    core: true,
    mcaMandatory: true,
    legalBasis: "Rule 8(1), Companies (CSR Policy) Rules 2014 — required for Form CSR-2 aggregation",
    fields: [
      { id: "openingBalance", label: "Opening balance", type: "currency", required: true },
      { id: "grantFromRainmatter", label: "Grant received from Rainmatter this FY", type: "currency", required: true },
      { id: "grantFromOtherSources", label: "Grant received from other sources this FY", type: "currency" },
      { id: "interestEarned", label: "Interest earned on grant corpus", type: "currency" },
      { id: "totalReceipts", label: "Total receipts", type: "currency", helpText: "Auto-calculated from the receipts above" },
      {
        id: "expenditure",
        label: "Expenditure by category — budget vs. actual",
        type: "repeatable",
        required: true,
        helpText: "Budget = approved budget. Actual = expenditure actually incurred this year. Variance is calculated automatically.",
        columns: [
          { id: "category", label: "Category", type: "dropdown", options: ["Personnel & Salaries", "Travel & Field Operations", "Community Engagement & Events", "Equipment, Materials, Inputs", "Research, Documentation, Publications", "Capacity Building", "Monitoring & Evaluation", "Overheads"] },
          { id: "budgeted", label: "Budgeted (₹)", type: "currency" },
          { id: "actual", label: "Actual (₹)", type: "currency" },
        ],
      },
      { id: "closingBalance", label: "Closing / unspent balance", type: "currency", helpText: "Auto-calculated: total receipts minus total expenditure" },
      {
        id: "unspentTreatment",
        label: "Unspent funds treatment",
        type: "repeatable",
        helpText: "Required under Rule 7(3) if any unspent balance exists at year-end. One row per project status category.",
        columns: [
          { id: "category", label: "Category", type: "dropdown", options: ["Unspent from ongoing project", "Unspent from completed project"] },
          { id: "amount", label: "Amount (₹)", type: "currency" },
          { id: "treatment", label: "Proposed treatment", type: "dropdown", options: ["Carry forward with Rainmatter approval", "Return to Rainmatter", "Transferred to Schedule VII Fund"] },
        ],
      },
      {
        id: "otherFunders",
        label: "Other funders this year",
        type: "repeatable",
        helpText: "Required for the additionality assessment in Section A8 — list every other funder supporting this project in the current year.",
        columns: [
          { id: "funderName", label: "Funder name", type: "text" },
          { id: "amount", label: "Amount (₹)", type: "currency" },
          { id: "purpose", label: "Purpose", type: "text" },
        ],
      },
      { id: "utilisationCertificate", label: "Fund Utilisation Certificate", type: "file", required: true },
      { id: "auditDocuments", label: "Audit documents / financial statements", type: "file" },
    ],
  },
  {
    id: "a3",
    order: 3,
    code: "A3",
    title: "Annual Output Summary",
    core: true,
    mcaMandatory: true,
    fields: [
      {
        id: "outputs",
        label: "Output indicators",
        type: "repeatable",
        required: true,
        helpText: "Add one row per output indicator per project/intervention. % achievement is calculated automatically where target and actual are both numeric. Select indicators from the Metric Menu where possible — at least 2 standard indicators per thematic area.",
        columns: [
          { id: "programme", label: "Project / Intervention", type: "text" },
          { id: "indicator", label: "Output indicator", type: "text" },
          { id: "unit", label: "Unit", type: "text" },
          { id: "stakeholderType", label: "Stakeholder / beneficiary type", type: "text" },
          { id: "beneficiaryCount", label: "Beneficiary count", type: "number" },
          { id: "annualTarget", label: "Annual target", type: "number" },
          { id: "annualActual", label: "Annual actual", type: "number" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
    ],
  },
  {
    id: "a4",
    order: 4,
    code: "A4",
    title: "Outcomes & Impact",
    core: true,
    legalBasis: "MCA Rule 8(3) impact-assessment dimensions: Relevance, Effectiveness, Efficiency, Sustainability, Additionality — this section and Section A5 provide evidence for Effectiveness, Efficiency and Relevance.",
    fields: [
      {
        id: "outcomes",
        label: "Outcomes observed",
        type: "repeatable",
        required: true,
        helpText: "Changes resulting from activities — not the activities themselves. Use indicators from your Theory of Change or the Metric Menu.",
        columns: [
          { id: "programme", label: "Project / Intervention", type: "text" },
          { id: "category", label: "Category", type: "dropdown", options: ["Income", "Knowledge & Skills", "Practices", "Behaviour/Attitudes", "Ecological Change"] },
          { id: "outcomeObserved", label: "Outcome observed", type: "text" },
          { id: "baseline", label: "Baseline (if known)", type: "text" },
          { id: "stakeholderType", label: "Stakeholder / beneficiary type", type: "text" },
          { id: "beneficiaryCount", label: "Beneficiary count", type: "number" },
          { id: "target", label: "Annual target", type: "number" },
          { id: "actual", label: "Annual actual", type: "number" },
          { id: "evidence", label: "Evidence", type: "text" },
        ],
      },
      {
        id: "impact",
        label: "Impact statements",
        type: "repeatable",
        helpText: "Distinguish impact anticipated in the future from impact already observed — do not represent an anticipated impact as already achieved.",
        columns: [
          { id: "kind", label: "Anticipated / Observed", type: "dropdown", options: ["Anticipated", "Observed"] },
          { id: "level", label: "Level", type: "dropdown", options: ["Community", "District", "State/National", "Policy"] },
          { id: "stakeholderType", label: "Stakeholder / beneficiary type", type: "text" },
          { id: "beneficiaryCount", label: "Beneficiary count", type: "number" },
          { id: "statement", label: "Impact statement", type: "text" },
          { id: "evidence", label: "Evidence", type: "text" },
        ],
      },
    ],
  },
  {
    id: "a5",
    order: 5,
    code: "A5",
    title: "Funding Relevance",
    core: true,
    legalBasis: "MCA Rule 8(3) impact-assessment dimensions: Relevance, Effectiveness, Efficiency",
    fields: [
      { id: "effectiveness", label: "Effectiveness — did activities produce the intended outcomes?", type: "longtext", wordLimit: 200 },
      { id: "efficiency", label: "Efficiency — was the investment reasonable given the results? Include cost-per-beneficiary if possible.", type: "longtext", wordLimit: 150 },
      { id: "relevance", label: "Relevance — were activities relevant to community / ecosystem needs?", type: "longtext", wordLimit: 150 },
    ],
  },
  {
    id: "a6",
    order: 6,
    code: "A6",
    title: "Theory of Change Assessment",
    description: "Applicable to grantees that have a documented Theory of Change for their project(s).",
    fields: [
      {
        id: "unintendedOutcomes",
        label: "Unintended outcomes",
        type: "repeatable",
        columns: [
          { id: "outcome", label: "Unintended outcome", type: "text" },
          { id: "sign", label: "Positive / Negative", type: "dropdown", options: ["Positive", "Negative"] },
          { id: "response", label: "How you responded", type: "text" },
        ],
      },
      { id: "doDifferently", label: "What would you do differently in the remaining grant years?", type: "longtext", wordLimit: 200 },
      { id: "keyLearning", label: "Most important learning about your Theory of Change this year", type: "longtext", wordLimit: 150 },
    ],
  },
  {
    id: "a7",
    order: 7,
    code: "A7",
    title: "Sustainability, Scaling, Convergence & Risk",
    fields: [
      {
        id: "sustainabilityMechanisms",
        label: "Sustainability mechanisms",
        type: "repeatable",
        helpText: "Tick every mechanism that applies and describe it. Explain absent mechanisms where relevant.",
        columns: [
          { id: "mechanism", label: "Mechanism", type: "dropdown", options: ["Community-owned structures", "Exit strategy", "Capacity building", "Institutional ownership transfer", "Revenue / cost-recovery model", "Policy change", "Ecological self-sustainability", "Long-term maintenance", "Other"] },
          { id: "checked", label: "Applies?", type: "checkbox" },
          { id: "description", label: "Description", type: "text" },
        ],
      },
      { id: "biggestSustainabilityRisk", label: "Biggest sustainability risk", type: "longtext", wordLimit: 100 },
      { id: "potentialForReplication", label: "Potential for the project to be expanded or replicated elsewhere?", type: "radio", options: ["Yes", "No"] },
      { id: "potentialGeographies", label: "Geographies it can be scaled to", type: "text", conditionalOn: { fieldId: "potentialForReplication", equals: "Yes" } },
      { id: "targetAudienceSize", label: "Target audience size", type: "text", conditionalOn: { fieldId: "potentialForReplication", equals: "Yes" } },
      { id: "scalingChallenges", label: "Challenges foreseen in scaling up", type: "longtext" },
      { id: "governmentSchemes", label: "Convergence with government schemes / missions", type: "longtext" },
      {
        id: "risks",
        label: "Risk register — risk & mitigation",
        type: "repeatable",
        columns: [
          { id: "riskType", label: "Risk type", type: "text" },
          { id: "riskFaced", label: "Risk faced", type: "text" },
          { id: "mitigation", label: "Mitigation", type: "text" },
          { id: "effect", label: "Effect on outcomes/impact", type: "text" },
          { id: "likelihood", label: "Likelihood", type: "dropdown", options: ["Low", "Medium", "High"] },
          { id: "impactLevel", label: "Impact", type: "dropdown", options: ["Low", "Medium", "High"] },
          { id: "status", label: "Status", type: "dropdown", options: ["Resolved", "Active", "Emerging"] },
        ],
      },
    ],
  },
  {
    id: "a8",
    order: 8,
    code: "A8",
    title: "Additionality",
    legalBasis: "MCA Rule 8(3) impact-assessment dimension: Additionality",
    fields: [
      {
        id: "whatWouldNotHappen",
        label: "What would not have happened without this grant",
        type: "repeatable",
        helpText: "One row per distinct claim. Be specific about scale, speed, or quality — avoid generic statements.",
        columns: [
          { id: "claim", label: "What would not have happened", type: "text" },
          { id: "whyFundingCritical", label: "Why Rainmatter funding was critical", type: "text" },
        ],
      },
      { id: "similarActivitiesFunded", label: "Were similar activities funded by government or other donors in this geography?", type: "radio", options: ["Yes", "No"] },
      { id: "howDiffered", label: "Counterfactual note — how your work differed from or complemented those activities", type: "longtext", wordLimit: 150, conditionalOn: { fieldId: "similarActivitiesFunded", equals: "Yes" } },
    ],
  },
  {
    id: "a9",
    order: 9,
    code: "A9",
    title: "Challenges & Adaptive Management",
    core: true,
    fields: [
      {
        id: "challenges",
        label: "Challenges encountered",
        type: "repeatable",
        required: true,
        columns: [
          { id: "challenge", label: "Challenge encountered", type: "text" },
          { id: "impactLevel", label: "Impact level", type: "dropdown", options: ["Minor", "Moderate", "Significant"] },
          { id: "action", label: "Action taken / planned", type: "text" },
        ],
      },
    ],
  },
  {
    id: "a10",
    order: 10,
    code: "A10",
    title: "Deviations from Project Plan",
    core: true,
    mcaMandatory: true,
    legalBasis: "MCA mandatory if applicable — material deviations require written Rainmatter approval before implementation",
    fields: [
      {
        id: "deviations",
        label: "Deviations from project plan",
        type: "repeatable",
        helpText: "Flag early — Rainmatter is a partner, not an auditor. Leave blank if there were no deviations this year.",
        columns: [
          { id: "deviationType", label: "Deviation type", type: "dropdown", options: ["Scope", "Geography", "Budget Head", "Timeline", "Personnel", "None"] },
          { id: "description", label: "Description", type: "text" },
          { id: "reason", label: "Reason", type: "text" },
          { id: "rainmatterNotified", label: "Rainmatter notified?", type: "dropdown", options: ["Yes", "No", "Not applicable"] },
        ],
      },
    ],
  },
  {
    id: "a11",
    order: 11,
    code: "A11",
    title: "Stakeholder & Community Feedback",
    fields: [
      {
        id: "feedback",
        label: "Feedback received",
        type: "repeatable",
        helpText: "One row per feedback source.",
        columns: [
          { id: "source", label: "Feedback source", type: "dropdown", options: ["Community members / beneficiaries", "Local government / panchayat", "Partner organisations", "Other funders / collaborators"] },
          { id: "keyFeedback", label: "Key feedback received", type: "text" },
          { id: "howInfluenced", label: "How it influenced your work", type: "text" },
        ],
      },
      { id: "communityConcerns", label: "Any community concerns or tensions this year?", type: "radio", options: ["No", "Yes"] },
      { id: "concernsDescription", label: "Describe the concerns or tensions", type: "longtext", wordLimit: 100, conditionalOn: { fieldId: "communityConcerns", equals: "Yes" } },
    ],
  },
  {
    id: "a12",
    order: 12,
    code: "A12",
    title: "Collaboration & Knowledge Sharing",
    fields: [
      { id: "awareOfOtherGrantees", label: "Are you aware of other Rainmatter grantees working in similar areas?", type: "radio", options: ["Yes", "No"] },
      { id: "inContact", label: "Are you in contact with them?", type: "radio", options: ["Yes", "No"], conditionalOn: { fieldId: "awareOfOtherGrantees", equals: "Yes" } },
      { id: "collaborationNotes", label: "Notes", type: "text", conditionalOn: { fieldId: "awareOfOtherGrantees", equals: "Yes" } },
      { id: "keyLearning", label: "Key learning this year worth sharing with the Rainmatter network", type: "longtext", wordLimit: 60, helpText: "1–2 sentences." },
    ],
  },
  {
    id: "a13",
    order: 13,
    code: "A13",
    title: "SDG Alignment",
    fields: [
      {
        id: "sdgRows",
        label: "SDG alignment",
        type: "repeatable",
        helpText: "List only SDGs genuinely addressed, each with a one-line explanation of contribution.",
        columns: [
          { id: "sdgGoal", label: "SDG goal", type: "dropdown", options: ["1. No Poverty", "2. Zero Hunger", "3. Good Health and Well-being", "4. Quality Education", "5. Gender Equality", "6. Clean Water and Sanitation", "7. Affordable and Clean Energy", "8. Decent Work and Economic Growth", "13. Climate Action", "14. Life Below Water", "15. Life on Land", "17. Partnerships for the Goals"] },
          { id: "relevantTarget", label: "Relevant target", type: "text" },
          { id: "contribution", label: "How your work contributes", type: "text" },
        ],
      },
    ],
  },
  {
    id: "a14",
    order: 14,
    code: "A14",
    title: "MCA Compliance",
    core: true,
    mcaMandatory: true,
    legalBasis: "Feeds into CSR-2 and Board CSR reporting — see the CSR-2 Rollup Map for the field-to-form mapping",
    fields: [
      { id: "scheduleViiHead", label: "Schedule VII head(s)", type: "dropdown", required: true, mcaMandatory: true, options: ["Environmental sustainability", "Education", "Poverty & livelihoods", "Health", "Rural development", "Other"] },
      { id: "modeOfImplementation", label: "Mode of implementation", type: "radio", required: true, mcaMandatory: true, options: ["Direct", "Through Implementing Agency"] },
      { id: "localAreaStatus", label: "Is this a local-area project (per Section 135(5))?", type: "radio", required: true, options: ["Yes", "No"] },
      { id: "states", label: "State(s)", type: "text", required: true, mcaMandatory: true },
      { id: "districts", label: "District(s)", type: "text", required: true, mcaMandatory: true },
      { id: "directBeneficiaries", label: "Direct beneficiaries", type: "number", required: true, mcaMandatory: true },
      { id: "indirectBeneficiaries", label: "Indirect beneficiaries", type: "number" },
      { id: "csrExpenditure", label: "CSR expenditure", type: "currency", required: true, mcaMandatory: true },
      { id: "unspentCsrTransfer", label: "Unspent CSR account transfer", type: "currency" },
      { id: "scheduleViiFundTransfer", label: "Schedule VII fund transfer", type: "currency" },
      { id: "cumulativeProjectExpenditure", label: "Cumulative project expenditure", type: "currency", required: true },
      { id: "impactAssessmentStatus", label: "Impact assessment status (Rule 8(3))", type: "radio", options: ["Yes — attach report", "No", "Not applicable (< ₹1 Cr)"] },
    ],
  },
];

export function getFormSection(sectionId: string): FormSection | undefined {
  return formSections.find((s) => s.id === sectionId);
}
