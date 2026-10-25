import type { FormSection } from "@/types";

/**
 * Schema for the digital Annual Impact Reporting form. Built from the
 * approved Annual Report Template, corrected against "Annual Impact
 * Reporting FY 2025–26: Form and Platform Corrections", then corrected
 * again against "Impact Reporting Form – Developer Review".
 *
 * Field labels are plain text here — the "1a. ", "2c. " style numbering is
 * computed at render time in FormQuestionPanel from each field's position
 * among the fields actually visible to the current answers, not baked into
 * the label string. That's deliberate: a hardcoded "1t." after a
 * conditionally-hidden "1s." used to visibly skip a letter whenever the
 * condition wasn't met (exactly the "1r jumps to 1t" bug this review
 * flagged) — computing it from the visible set means the next question
 * always continues the sequence with no gap.
 *
 * Every section ends with a "Remark" field (free text for anything the
 * grantee couldn't fit elsewhere in that section), per the review.
 *
 * Field `id`s are unchanged from the prior revision so the localStorage-
 * backed live dashboard wiring (lib/submission-transform.ts) keeps working.
 */

const SCHEDULE_VII_HEADS = [
  "(i) Eradicating hunger, poverty and malnutrition, promoting healthcare including preventive health care and sanitation",
  "(ii) Promoting education, including special education and employment-enhancing vocation skills, and livelihood enhancement projects",
  "(iii) Promoting gender equality, empowering women, and reducing inequalities faced by socially/economically backward groups",
  "(iv) Ensuring environmental sustainability, ecological balance, animal welfare, agroforestry, conservation of natural resources",
  "(v) Protection of national heritage, art and culture, restoration of buildings/sites of historical importance",
  "(vi) Measures for benefit of armed forces veterans, war widows and their dependents",
  "(vii) Training to promote rural sports, nationally recognised sports, Paralympic and Olympic sports",
  "(viii) Contribution to the Prime Minister's National Relief Fund or PM CARES Fund or any other fund for socio-economic development/relief",
  "(ix) Contribution to incubators/research in science, technology, engineering or medicine funded by Central/State Government",
  "(x) Rural development projects",
  "(xi) Slum area development",
  "(xii) Disaster management, including relief, rehabilitation and reconstruction",
];

const SDG_GOALS = [
  "1. No Poverty",
  "2. Zero Hunger",
  "3. Good Health and Well-being",
  "4. Quality Education",
  "5. Gender Equality",
  "6. Clean Water and Sanitation",
  "7. Affordable and Clean Energy",
  "8. Decent Work and Economic Growth",
  "9. Industry, Innovation and Infrastructure",
  "10. Reduced Inequality",
  "11. Sustainable Cities and Communities",
  "12. Responsible Consumption and Production",
  "13. Climate Action",
  "14. Life Below Water",
  "15. Life on Land",
  "16. Peace, Justice and Strong Institutions",
  "17. Partnerships for the Goals",
];

const REMARK_HELP = "Describe any issues you faced while completing this section, or add information you could not enter in the fields above.";

export const formSections: FormSection[] = [
  {
    id: "a1",
    order: 1,
    code: "1",
    title: "Grantee Details",
    legalBasis: "MCA mandatory: Required for CSR-2 (Rule 12(1B) of the Companies (Accounts) Rules, 2014).",
    fields: [
      { id: "orgName", label: "Partner Grantee Organisation Name", type: "text" },
      { id: "orgType", label: "Organisation Type", type: "text", helpText: "For Example: Section 8 Company/ Trust/ Society/ Other" },
      { id: "fcraRegNumber", label: "FCRA Registration Number (if applicable)", type: "text" },
      { id: "csrRegNumber", label: "CSR Registration Number", type: "text" },
      { id: "typeOfFunding", label: "Type of Funding", type: "dropdown", options: ["Project-Based", "Institutional Grant"] },
      { id: "grantAgreement", label: "Grant Agreement", type: "file", helpText: "Please attach/ hyperlink here" },
      { id: "grantAgreementRefNumber", label: "Grant Agreement Reference Number (if any)", type: "text" },
      { id: "grantAgreementStartDate", label: "Grant Agreement Start Date (as per the Grant Agreement)", type: "date" },
      { id: "grantAgreementEndDate", label: "Grant Agreement End Date (as per the Grant Agreement)", type: "date" },
      { id: "scheduleViiHead", label: "Schedule VII Head(s)", type: "multiselect", options: SCHEDULE_VII_HEADS },
      { id: "modeOfImplementation", label: "Mode of Implementation", type: "dropdown", options: ["Direct", "Through implementing partner"] },
      { id: "grantYear", label: "Grant year for assessment", type: "text", helpText: "e.g., FY April 2025–March 2026 or FY January 2026–March 2026" },
      { id: "totalFundsReceivedFY", label: "Total Funds Received in FY 2025–26 (₹)", type: "currency" },
      { id: "amountAllocatedFY", label: "Amount Allocated for FY 2025–26 (as per the Grant Agreement) (₹)", type: "currency" },
      { id: "cumulativeGrantReceived", label: "Cumulative Grant Received (until FY 2025–26) (₹)", type: "currency" },
      { id: "totalGrantAmountAgreement", label: "Total Grant Amount as per the Agreement (₹)", type: "currency" },
      { id: "cumulativeExpenditure", label: "Cumulative Expenditure (all years until FY 2025–26) (₹)", type: "currency" },
      { id: "projectStatus", label: "Project Status", type: "dropdown", options: ["Ongoing", "Completed this year", "Extended"] },
      { id: "completionDate", label: "Date of Completion (if completed this year)", type: "date", helpText: "DD/MM/YYYY", conditionalOn: { fieldId: "projectStatus", equals: "Completed this year" } },
      { id: "iaByInternalTeam", label: "Was this project subject to Impact Assessment this year? (Rule 8(3)): By Internal Team", type: "checkbox" },
      {
        id: "iaByExternalAgency",
        label: "Was this project subject to Impact Assessment this year? (Rule 8(3)): By an External Assessment Agency",
        type: "checkbox",
        mcaMandatory: true,
        tierGate: ["B", "C"],
        helpText: "Mandatory third-party impact assessment per Rule 8(3) applies to Tier B and C grantees. Default mapping — confirm against the current MCA threshold before relying on it.",
      },
      {
        id: "impactAssessmentReport",
        label: "Impact Assessment Report",
        type: "file",
        tierGate: ["B", "C"],
        helpText: "If the project was subject to impact assessment, please attach or hyperlink the report here.",
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a2",
    order: 2,
    code: "2",
    title: "Annual Financial Statement",
    fields: [
      {
        id: "receipts",
        label: "Receipts",
        type: "repeatable",
        helpText: "Category || Budget (₹) || Actual (₹) || Difference between Budget and Actual (₹) is calculated automatically.",
        columns: [
          { id: "category", label: "Category", type: "dropdown", options: ["Opening Balance (Related to the Grant)", "Grant received from Rainmatter in FY 2025–26", "Grant received from other sources in FY 2025–26", "Interest earned on grant corpus"] },
          { id: "budgeted", label: "Budget (₹)", type: "currency" },
          { id: "actual", label: "Actual (₹)", type: "currency" },
          { id: "variance", label: "Difference (₹)", type: "variance" },
        ],
      },
      { id: "fundUtilisationCertificate", label: "Fund Utilisation Certificate", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "totalReceipts", label: "TOTAL RECEIPTS", type: "currency", helpText: "Auto-calculated from the receipts above" },
      {
        id: "expenditure",
        label: "Expenditure",
        type: "repeatable",
        helpText: "Grantees may customise this according to their expense items, and add rows where required. Please attach FUC.",
        columns: [
          { id: "category", label: "Category", type: "dropdown", options: ["Personnel / Salaries", "Travel & Field Operations", "Community Engagement & Events", "Equipment, Materials, Inputs", "Research, Documentation, Publications", "Capacity Building", "Monitoring & Evaluation", "Overheads (max 5% per grant agreement)", "Others"] },
          { id: "budgeted", label: "Budgeted Expense (₹)", type: "currency" },
          { id: "actual", label: "Actual Expense (₹)", type: "currency" },
          { id: "variance", label: "Difference (₹)", type: "variance" },
        ],
      },
      { id: "totalExpenditure", label: "TOTAL EXPENDITURE", type: "currency", helpText: "Auto-calculated from the expenditure above" },
      { id: "closingBalance", label: "CLOSING BALANCE / UNSPENT", type: "currency", helpText: "Auto-calculated: total receipts minus total expenditure" },
      {
        id: "unspentTreatment",
        label: "Unspent Funds Treatment",
        type: "repeatable",
        columns: [
          { id: "category", label: "Category", type: "dropdown", options: ["Unspent from ONGOING project/ interventions", "Unspent from COMPLETED project/ interventions"] },
          { id: "amount", label: "Amount (₹)", type: "currency" },
          { id: "treatment", label: "Proposed Treatment", type: "dropdown", options: ["Carry forward with Rainmatter approval", "Return to Rainmatter", "Transferred to Schedule VII Fund (specify Fund name)"] },
        ],
      },
      {
        id: "otherFunders",
        label: "Other Funders this Year",
        type: "repeatable",
        helpText: "Required for additionality assessment of impact attribution to Rainmatter Foundation Grant.",
        columns: [
          { id: "funderName", label: "Funder Name", type: "text" },
          { id: "amount", label: "Amount (₹)", type: "currency" },
          { id: "purpose", label: "Purpose", type: "text" },
        ],
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a3",
    order: 3,
    code: "3",
    title: "Programme/ Project/ Intervention Details",
    fields: [
      {
        id: "projects",
        label: "Programmes / Projects / Interventions",
        type: "repeatable",
        helpText: "If multiple programmes/projects, add one row per project.",
        columns: [
          { id: "name", label: "Programme/ Project Name/ Intervention Name", type: "text" },
          { id: "startDate", label: "Programme/ Project/Intervention Start Date", type: "date" },
          { id: "endDate", label: "Programme/ Project/ Intervention End Date", type: "date" },
          { id: "state", label: "Project/ Intervention Geography: State(s)", type: "text" },
          { id: "district", label: "Project Geography: District(s)", type: "text" },
          { id: "gpsCoordinates", label: "GPS Coordinates of Key Intervention Sites", type: "text" },
          { id: "gisLink", label: "GIS / Map Link (Optional)", type: "text" },
          { id: "localArea", label: "Is this a Local Area (Bangalore, KA project)? (per Section 135(5))", type: "dropdown", options: ["Yes", "No"] },
          { id: "status", label: "Project/ Intervention Status", type: "dropdown", options: ["Ongoing", "Completed", "Started in FY 2025–26"] },
          { id: "activities", label: "Programme/ Project Activities (For Project-based funding)", type: "text", helpText: "Enlist the activities undertaken under the project." },
          { id: "interventionDetails", label: "Intervention Details (for Institution-based funding)", type: "text", helpText: "Enlist the activities undertaken under the intervention(s)." },
        ],
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a4",
    order: 4,
    code: "4",
    title: "Output Summary",
    fields: [
      {
        id: "outputs",
        label: "Output Indicators",
        type: "repeatable",
        helpText: "Grantees are free to add more rows to accommodate multiple projects/interventions and all outputs. Feel free to add disaggregated beneficiary data, if available. % Achievement of the Target is calculated automatically.",
        columns: [
          { id: "programme", label: "Programme/Project/Intervention Name", type: "text" },
          { id: "associatedActivities", label: "Associated Activities", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "baseline", label: "Baseline Output (if any/ if applicable)", type: "text" },
          { id: "indicator", label: "Output Indicator", type: "text" },
          { id: "definition", label: "Definition of Output", type: "text" },
          { id: "annualTarget", label: "Annual Target", type: "number" },
          { id: "annualActual", label: "Annual Actual", type: "number" },
          { id: "remarks", label: "Remarks, if any", type: "text" },
        ],
      },
      { id: "totalDirectBeneficiaries", label: "Total Direct Beneficiaries (individuals)", type: "number" },
      { id: "totalHouseholds", label: "Total Households (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCollectives", label: "Total Collectives (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCommunities", label: "Total Communities (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalSchools", label: "Total Schools (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalIndirectBeneficiaries", label: "Total Indirect Beneficiaries (individuals)", type: "number" },
      { id: "otherStakeholders", label: "Other Stakeholders (if any)", type: "text", helpText: "Individually mention the type and count." },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a5",
    order: 5,
    code: "5",
    title: "Outcomes Summary",
    fields: [
      {
        id: "outcomes",
        label: "Outcome Indicators",
        type: "repeatable",
        helpText: "Grantees are free to add more rows to accommodate multiple programmes/projects/interventions. % Achievement of the Target is calculated automatically.",
        columns: [
          { id: "programme", label: "Programme/Project/Intervention Name", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "indicator", label: "Outcome Indicator", type: "text" },
          { id: "definition", label: "Definition of Outcome", type: "text" },
          { id: "baseline", label: "Baseline Outcome (if any/ if applicable)", type: "text" },
          { id: "outcomesObserved", label: "Outcomes Observed", type: "text" },
          { id: "annualTarget", label: "Annual Target", type: "number" },
          { id: "annualActual", label: "Annual Actual", type: "number" },
          { id: "evidence", label: "Evidence", type: "evidence" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      { id: "totalDirectBeneficiaries", label: "Total Direct Beneficiaries (individuals)", type: "number" },
      { id: "totalHouseholds", label: "Total Households (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCollectives", label: "Total Collectives (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCommunities", label: "Total Communities (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalSchools", label: "Total Schools (if applicable)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalIndirectBeneficiaries", label: "Total Indirect Beneficiaries (individuals)", type: "number" },
      { id: "otherStakeholders", label: "Other Stakeholders (if any)", type: "text", helpText: "Individually mention the type and count." },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a6",
    order: 6,
    code: "6",
    title: "Impact Summary",
    legalBasis: "MCA prescribed Impact Assessment dimensions (Rule 8(3)): Relevance, Effectiveness, Efficiency, Sustainability and Additionality.",
    fields: [
      {
        id: "impactCommunity",
        label: "Impact: At Community/ City/ Village Level",
        type: "repeatable",
        columns: [
          { id: "programme", label: "Programme/ Project/Intervention", type: "text" },
          { id: "impactAnticipated", label: "Impact Anticipated in the Future (If Impact not yet Observed)", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "baseline", label: "Baseline Impact (if any/ if collected)", type: "text" },
          { id: "impactObserved", label: "Impact Observed (If Impacts achieved)", type: "text" },
          { id: "evidence", label: "Evidence", type: "evidence" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      {
        id: "impactDistrict",
        label: "Impact: At District Level (if any)",
        type: "repeatable",
        columns: [
          { id: "programme", label: "Programme/ Project/Intervention", type: "text" },
          { id: "impactAnticipated", label: "Impact Anticipated in the Future (If Impact not yet Observed)", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "baseline", label: "Baseline Impact (if any/ if collected)", type: "text" },
          { id: "impactObserved", label: "Impact Observed (If Impacts achieved)", type: "text" },
          { id: "evidence", label: "Evidence", type: "evidence" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      {
        id: "impactState",
        label: "Impact: At State/ National Level (if any)",
        type: "repeatable",
        columns: [
          { id: "programme", label: "Programme/ Project/Intervention", type: "text" },
          { id: "impactAnticipated", label: "Impact Anticipated in the Future (If Impact not yet Observed)", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "baseline", label: "Baseline Impact (if any/ if collected)", type: "text" },
          { id: "impactObserved", label: "Impact Observed (If Impacts achieved)", type: "text" },
          { id: "evidence", label: "Evidence", type: "evidence" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      {
        id: "impactPolicy",
        label: "Impact: At Policy Level (if any)",
        type: "repeatable",
        columns: [
          { id: "programme", label: "Programme/ Project/Intervention", type: "text" },
          { id: "impactAnticipated", label: "Impact Anticipated in the Future (If Impact not yet Observed)", type: "text" },
          { id: "stakeholderType", label: "Stakeholder/ Beneficiary Type", type: "text" },
          { id: "stakeholderCount", label: "Stakeholder/ Beneficiary Count", type: "number" },
          { id: "baseline", label: "Baseline Impact (if any/ if collected)", type: "text" },
          { id: "impactObserved", label: "Impact Observed (If Impacts achieved)", type: "text" },
          { id: "evidence", label: "Evidence", type: "evidence" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      { id: "totalDirectBeneficiaries", label: "Total Direct Beneficiaries (individuals) (of all projects put together)", type: "number" },
      { id: "totalHouseholds", label: "Total Households (if applicable) (of all projects put together)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCollectives", label: "Total Collectives (if applicable) (of all projects put together)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalCommunities", label: "Total Communities (if applicable) (of all projects put together)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalSchools", label: "Total Schools (if applicable) (of all projects put together)", type: "text", helpText: "Individually mention the type and count." },
      { id: "totalIndirectBeneficiaries", label: "Total Indirect Beneficiaries (individuals) (of all projects put together)", type: "number" },
      { id: "otherStakeholders", label: "Other Stakeholders (if any) (of all projects put together)", type: "text", helpText: "Individually mention the type and count." },
      { id: "relevance", label: "RELEVANCE: Were activities relevant to community/ecosystem needs?", type: "longtext", wordLimit: 150, helpText: "MCA dimension: Relevance" },
      { id: "efficiency", label: "EFFICIENCY: Were the investments reasonable enough in comparison to the produced results? Include cost-per-beneficiary if possible.", type: "longtext", wordLimit: 150, helpText: "MCA dimension: Efficiency" },
      { id: "effectiveness", label: "EFFECTIVENESS: Did activities produce intended outcomes?", type: "longtext", wordLimit: 200, helpText: "MCA dimension: Effectiveness" },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a7",
    order: 7,
    code: "7",
    title: "Stakeholder & Community Feedback",
    fields: [
      {
        id: "feedback",
        label: "Feedback Received",
        type: "repeatable",
        columns: [
          { id: "project", label: "Project/ Intervention Name", type: "text" },
          { id: "source", label: "Feedback Source", type: "dropdown", options: ["Community members / beneficiaries", "Local government / panchayat", "Partner organisations", "Other funders / collaborators", "Volunteers (if any)"] },
          { id: "keyFeedback", label: "Key Feedback Received", type: "text" },
          { id: "howInfluenced", label: "How It Influenced Your Work", type: "text" },
          { id: "relevantLinks", label: "Relevant Link(s)", type: "text" },
        ],
      },
      { id: "concernsOrTensions", label: "Were there any concerns or tensions among any stakeholders, in the past financial year?", type: "radio", options: ["No", "Yes"] },
      { id: "concernsDescription", label: "Elaborate on your above (7b) answer", type: "longtext", wordLimit: 100 },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a8",
    order: 8,
    code: "8",
    title: "Funding Relevance",
    fields: [
      {
        id: "whatWouldNotHappen",
        label: "What Would NOT Have Happened Without This Grant",
        type: "repeatable",
        helpText: "One row per distinct claim. Be specific about scale, speed, or quality: avoid generic statements.",
        columns: [
          { id: "claim", label: "What Would NOT Have Happened", type: "text" },
          { id: "whyFundingCritical", label: "Why Rainmatter Funding Was Critical", type: "text" },
        ],
      },
      { id: "counterfactualNote", label: "Counterfactual note: Were similar activities funded by government or other donors in this geography? If yes, describe how your work was different or complementary", type: "longtext", wordLimit: 150 },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a9",
    order: 9,
    code: "9",
    title: "Challenges & Adaptive Management",
    fields: [
      {
        id: "challengesEncountered",
        label: "Challenges Encountered",
        type: "repeatable",
        columns: [
          { id: "project", label: "Project/ Intervention", type: "text" },
          { id: "challenge", label: "Challenge Encountered", type: "text" },
          { id: "impactLevel", label: "Impact Level", type: "dropdown", options: ["Minor", "Moderate", "Significant"] },
          { id: "action", label: "Action Taken / Planned", type: "text" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      {
        id: "challengesForeseen",
        label: "Challenges Foreseen",
        type: "repeatable",
        columns: [
          { id: "project", label: "Project/ Intervention", type: "text" },
          { id: "challenge", label: "Challenge Foreseen", type: "text" },
          { id: "impactLevel", label: "Impact Level", type: "dropdown", options: ["Minor", "Moderate", "Significant"] },
          { id: "action", label: "Action Taken / Planned", type: "text" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a10",
    order: 10,
    code: "10",
    title: "Deviations from Project Plan",
    legalBasis: "MCA mandatory if applicable: material deviations require written Rainmatter approval before implementation.",
    fields: [
      {
        id: "deviations",
        label: "Deviations from Project Plan",
        type: "repeatable",
        helpText: "Flag early: Rainmatter is a partner, not an auditor. Leave blank if there were no deviations this year.",
        columns: [
          { id: "project", label: "Project/ Intervention", type: "text" },
          { id: "deviationType", label: "Deviation Type", type: "dropdown", options: ["Scope", "Geography", "Budget Head", "Timeline", "Personnel", "Others", "None"] },
          { id: "description", label: "Description", type: "text" },
          { id: "reason", label: "Reason", type: "text" },
          { id: "rainmatterNotified", label: "Rainmatter Notified?", type: "dropdown", options: ["Yes", "No", "N/A"] },
          { id: "notifiedDate", label: "Date Notified (if Yes)", type: "date" },
          { id: "remarks", label: "Remarks", type: "text" },
        ],
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a11",
    order: 11,
    code: "11",
    title: "Theory of Change Assessment",
    description: "Applicable to the grantees that have ToCs for their project(s).",
    fields: [
      { id: "theoryOfChangeDescription", label: "Describe your organisation's Theory of Change", type: "longtext", helpText: "You may describe it here, or attach/link an existing document below: either is acceptable." },
      {
        id: "theoryOfChangeDocument",
        label: "Theory of Change Document",
        type: "file",
        helpText:
          "Attach or hyperlink an existing Theory of Change document, if you have one. A file submitted via hyperlink is retained by Rainmatter as an independent copy at the version available when you submit — it will not change later if the source document, link, or sharing permissions change.",
      },
      { id: "assumptionsTrue", label: "What ASSUMPTIONS in your Theory of Change are proving TRUE this year?", type: "longtext", wordLimit: 150 },
      { id: "assumptionsChallenged", label: "What ASSUMPTIONS are being CHALLENGED? And have you ADAPTED your approach as a result? If so, how?", type: "longtext" },
      {
        id: "unintendedOutcomes",
        label: "Unintended Outcomes (positive and negative)",
        type: "repeatable",
        columns: [
          { id: "outcome", label: "Unintended Outcome", type: "text" },
          { id: "sign", label: "Positive / Negative", type: "dropdown", options: ["Positive", "Negative"] },
          { id: "response", label: "How You Responded", type: "text" },
        ],
      },
      { id: "keyLearning", label: "Most important learning about your Theory of Change this year", type: "longtext", wordLimit: 150 },
      { id: "doDifferently", label: "What would you do DIFFERENTLY in the remaining grant years based on this year's learnings?", type: "longtext" },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a12",
    order: 12,
    code: "12",
    title: "Sustainability, Scaling, Convergence & Risk Mitigation Narrative",
    description:
      "Complete the relevant parts for each project or intervention. If reporting on multiple projects, identify the relevant project in each applicable record. Add evidence where requested.",
    fields: [
      {
        id: "sustainabilityProjects",
        label: "A. Sustainability — will the change persist after the grant ends? Tick all applicable mechanisms and describe each.",
        type: "sustainabilityProjects",
        helpText: "Add a separate project/intervention record for each project.",
      },
      {
        id: "scalingRecords",
        label: "B. Scaling — is there potential for a project/intervention to be expanded or replicated in other regions?",
        type: "scalingRecords",
        helpText: "Enter the project/intervention in the descriptive question for each record.",
      },
      { id: "scalingOpportunities", label: "Looking ahead, what opportunities do you see for deeper collaboration or convergence to scale impact?", type: "longtext", wordLimit: 300 },
      {
        id: "convergenceRecords",
        label: "C. Convergence — how does the programme ensure coherence with national and/or international priorities through its various interventions?",
        type: "convergenceRecords",
        helpText: "Enter the project/intervention in the descriptive question for each record.",
      },
      {
        id: "riskProjects",
        label: "D. Risk & Mitigation",
        type: "riskProjects",
        helpText: "Add a separate project/intervention record as needed. All text boxes have a maximum of 300 words.",
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: "Issues faced while completing this section, or additional data that could not be provided above." },
    ],
  },
  {
    id: "a13",
    order: 13,
    code: "13",
    title: "Collaboration & Knowledge",
    fields: [
      { id: "awareOfOtherGrantees", label: "Are you aware of other Rainmatter grantees working in similar areas?", type: "radio", options: ["Yes", "No"] },
      { id: "inContact", label: "Are you in contact?", type: "radio", options: ["Yes", "No"] },
      { id: "collaborationNotes", label: "Notes", type: "text", helpText: "Mention if any collaborative work was done or sessions/workshops attended" },
      { id: "keyLearning", label: "Key learning this past financial year worth sharing with the Rainmatter network", type: "longtext", wordLimit: 100, helpText: "1–2 sentences." },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a14",
    order: 14,
    code: "14",
    title: "SDG Alignment",
    fields: [
      {
        id: "sdgRows",
        label: "SDG Alignment",
        type: "repeatable",
        columns: [
          { id: "sdgGoal", label: "SDG Goal", type: "dropdown", options: SDG_GOALS },
          { id: "relevantTarget", label: "Relevant Target", type: "text" },
          { id: "contribution", label: "How Your Work Contributes", type: "text" },
          { id: "unSdg", label: "UN SDG", type: "text" },
        ],
      },
      { id: "remarks", label: "Remark", type: "longtext", wordLimit: 200, helpText: REMARK_HELP },
    ],
  },
  {
    id: "a15",
    order: 15,
    code: "15",
    title: "Appendix: Supporting Documents",
    description: "Attach any supporting documents not already requested elsewhere in this form — photographs, videos, feedback records, press coverage, or additional evidence for the year's work.",
    fields: [
      { id: "appendixDoc1", label: "Supporting Document 1", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "appendixDoc2", label: "Supporting Document 2", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "appendixDoc3", label: "Supporting Document 3", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "appendixPhotoVideo", label: "Photographic / Video Evidence", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "appendixOtherEvidence", label: "Other Supporting Evidence or Records", type: "file", helpText: "Attach Here/ Hyperlink" },
      { id: "appendixNotes", label: "Description of Attached Documents", type: "longtext", wordLimit: 200, helpText: "Briefly describe what each attached document contains, if not self-evident from the file name." },
    ],
  },
];

export function getFormSection(sectionId: string): FormSection | undefined {
  return formSections.find((s) => s.id === sectionId);
}
