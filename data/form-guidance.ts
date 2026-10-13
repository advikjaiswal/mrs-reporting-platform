import type { FormGuidanceEntry } from "@/types";

/**
 * Guidance-panel copy — taken verbatim from "VIC_Minimum Reporting Standard
 * Form (FY25-26)". Only sections where the source workbook itself carries
 * guidance text (the top-of-sheet notes, the grantee tier table, and Section
 * 12's per-mechanism description prompts) have an entry here; nothing is
 * invented for sections the template leaves unannotated.
 */
export const formGuidance: FormGuidanceEntry[] = [
  {
    sectionId: "a1",
    whatToInclude: [
      "All requested information is mandatory, and the grantee partner is expected to provide all available information.",
      "Highlight any sensitive or confidential information in red, as the data will be utilised for the CSR Impact Assessment public report.",
    ],
    definitions: [
      { term: "Tier A", definition: "Grant ≤ ₹1 crore" },
      { term: "Tier B", definition: "Grant > ₹1 crore to ≤ ₹5 crore" },
      { term: "Tier C", definition: "Grant > ₹5 crore" },
    ],
  },
  {
    sectionId: "a12",
    whatToInclude: [
      "Exit Strategy Timeline — describe: planned project/intervention end date, exit start date, exit completion date, key transition milestones completed, responsible stakeholder after exit, evidence.",
      "Institutional Ownership Transfer — describe: planned end date, exit start date, exit completion date, key transition milestones completed, responsible stakeholder after exit, evidence.",
      "Community-owned structures established — describe: structure(s) established, number of structures, date(s) of establishment, members responsible for the functionality of the structure, roles and responsibilities transferred, functionality status, evidence.",
      "Capacity-Building for Local Stakeholders — describe: stakeholder group trained, number of individuals trained, skill/knowledge they were trained in, capacity assessment conducted, post-training competency level, follow-up support planned, evidence.",
      "Alternative revenue or cost-recovery model — describe: revenue model, primary source of revenue, estimated annual revenue, estimated annual operating cost, expected financial sustainability period, evidence.",
      "Policy change achieved that embeds the change — describe: policy/guideline/resolution name, level of implementation, date adopted, implementing agency, scope of implementation, evidence.",
      "Ecological threshold crossed — natural system now self-sustaining — describe: ecological asset restored, ecological objectives achieved, key ecological indicators demonstrating recovery, threshold criteria achieved (in comparison with the baseline data), evidence of ecosystem functioning without continued project intervention, monitoring period after intervention, method of verification.",
      "Long-Term Maintenance Strategies — describe: asset/system maintenance, maintenance agency, maintenance frequency, annual maintenance budget, funding source, monitoring mechanism, evidence.",
    ],
  },
];

export function getGuidanceForSection(sectionId: string): FormGuidanceEntry | undefined {
  return formGuidance.find((g) => g.sectionId === sectionId && !g.fieldId);
}
