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
    whatToInclude: [
      "Sustainability: select all relevant mechanisms and record dates, responsibilities, budgets, indicators and evidence in the dedicated fields that appear once a mechanism is ticked.",
      "Scaling: create one record per project/intervention, with geography, target audience, timeline, challenges and adaptation needs.",
      "Convergence: record government schemes/missions and national/international goals separately.",
      "Risk: each project/intervention gets its own risk table. Select Resolved, Active or Emerging for every risk.",
    ],
  },
];

export function getGuidanceForSection(sectionId: string): FormGuidanceEntry | undefined {
  return formGuidance.find((g) => g.sectionId === sectionId && !g.fieldId);
}
