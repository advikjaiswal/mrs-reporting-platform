import type { FormGuidanceEntry } from "@/types";

/**
 * Guidance-panel copy, taken from "VIC_Minimum Reporting Standard Form
 * (FY25-26)" and corrected per "Annual Impact Reporting FY 2025–26: Form and
 * Platform Corrections". The standing mandatory-fields / sensitive-info note
 * now lives once, at the bottom of every guidance panel (see
 * form-guidance-panel.tsx), so it's no longer duplicated into each section's
 * own entry here.
 */
const COLLECTIVES_NOTE = "By collectives we are looking at partnership/working with local group, SHGs, implementing partners, etc.";

export const formGuidance: FormGuidanceEntry[] = [
  {
    sectionId: "a1",
    definitions: [
      { term: "Tier A", definition: "Grant ≤ ₹1 crore" },
      { term: "Tier B", definition: "Grant > ₹1 crore to ≤ ₹5 crore" },
      { term: "Tier C", definition: "Grant > ₹5 crore" },
    ],
  },
  {
    sectionId: "a4",
    whatToInclude: [COLLECTIVES_NOTE],
  },
  {
    sectionId: "a5",
    whatToInclude: [COLLECTIVES_NOTE],
  },
  {
    sectionId: "a6",
    whatToInclude: [COLLECTIVES_NOTE],
  },
  {
    sectionId: "a14",
    definitions: [
      { term: "Relevant Target", definition: "Refer to https://sdgs.un.org/ and identify the specific SDG target(s) that the intervention is influencing." },
    ],
  },
  {
    sectionId: "a12",
    definitions: [
      { term: "Exit Strategy Timeline", definition: "Planned project/intervention end date, exit start date, exit completion date, key transition milestones completed, responsible stakeholder after exit, evidence." },
      { term: "Institutional Ownership Transfer", definition: "Planned end date, exit start date, exit completion date, key transition milestones completed, responsible stakeholder after exit, evidence." },
      { term: "Community-owned structures established", definition: "Structure(s) established, number of structures, date(s) of establishment, members responsible for the functionality of the structure, roles and responsibilities transferred, functionality status, evidence." },
      { term: "Capacity-Building for Local Stakeholders", definition: "Stakeholder group trained, number of individuals trained, skill/knowledge they were trained in, capacity assessment conducted, post-training competency level, follow-up support planned, evidence." },
      { term: "Alternative revenue or cost-recovery model", definition: "Revenue model, primary source of revenue, estimated annual revenue, estimated annual operating cost, expected financial sustainability period, evidence." },
      { term: "Policy change achieved that embeds the change", definition: "Policy/guideline/resolution name, level of implementation, date adopted, implementing agency, scope of implementation, evidence." },
      { term: "Ecological threshold crossed: natural system now self-sustaining", definition: "Ecological asset restored, ecological objectives achieved, key ecological indicators demonstrating recovery, threshold criteria achieved (vs. baseline), evidence of ecosystem functioning without continued project intervention, monitoring period after intervention, method of verification." },
      { term: "Long-Term Maintenance Strategies", definition: "Asset/system maintenance, maintenance agency, maintenance frequency, annual maintenance budget, funding source, monitoring mechanism, evidence." },
    ],
  },
];

export function getGuidanceForSection(sectionId: string): FormGuidanceEntry | undefined {
  return formGuidance.find((g) => g.sectionId === sectionId && !g.fieldId);
}
