import { SUSTAINABILITY_MECHANISMS, type SustainabilityMechanism, type SustainabilityMechanismName } from "@/types";

export const sustainabilityMechanisms: SustainabilityMechanism[] = [
  // Wildlife Conservation Trust
  { id: "sus-1", organisationId: "org-1", mechanism: "Community-owned structures", checked: true, description: "Village forest protection committees formally registered in both project districts." },
  { id: "sus-2", organisationId: "org-1", mechanism: "Capacity building", checked: true, description: "Community patrol members trained to continue monitoring independent of project staff." },
  { id: "sus-3", organisationId: "org-1", mechanism: "Institutional ownership transfer", checked: true, description: "Forest department has absorbed the conflict-response protocol into standard operations." },
  { id: "sus-4", organisationId: "org-1", mechanism: "Policy change", checked: true, description: "District-level grazing rotation guideline adopted, referencing project monitoring data." },
  { id: "sus-5", organisationId: "org-1", mechanism: "Revenue / cost-recovery model", checked: true, description: "Nursery saplings sold to neighbouring restoration projects at modest cost-recovery margin." },
  { id: "sus-6", organisationId: "org-1", mechanism: "Exit strategy", checked: false },
  { id: "sus-7", organisationId: "org-1", mechanism: "Ecological self-sustainability", checked: false },
  { id: "sus-8", organisationId: "org-1", mechanism: "Long-term maintenance", checked: false },

  // A representative mechanism for each remaining org, enough to populate their own pages
  { id: "sus-9", organisationId: "org-2", mechanism: "Community-owned structures", checked: true, description: "Village patrol networks formally constituted across 4 of 5 programme sites." },
  { id: "sus-10", organisationId: "org-2", mechanism: "Capacity building", checked: true, description: "Corridor-monitoring skills transferred to community rangers." },
  { id: "sus-11", organisationId: "org-3", mechanism: "Community-owned structures", checked: true, description: "Fisher co-management groups hold formal charters for mangrove-belt stewardship." },
  { id: "sus-12", organisationId: "org-3", mechanism: "Revenue / cost-recovery model", checked: true, description: "Eco-tourism pilot at the turtle nesting site under community management." },
  { id: "sus-13", organisationId: "org-4", mechanism: "Institutional ownership transfer", checked: true, description: "State rural livelihoods mission has adopted the collective-formation toolkit." },
  { id: "sus-14", organisationId: "org-4", mechanism: "Capacity building", checked: true, description: "Collective leaders trained as peer trainers for new groups." },
  { id: "sus-15", organisationId: "org-5", mechanism: "Capacity building", checked: true, description: "Lead farmers trained to run demonstration plots independently." },
  { id: "sus-16", organisationId: "org-6", mechanism: "Institutional ownership transfer", checked: true, description: "Government schools have absorbed bridge-class methodology into regular timetables." },
  { id: "sus-17", organisationId: "org-7", mechanism: "Long-term maintenance", checked: true, description: "School management committees budgeted for device upkeep." },
  { id: "sus-18", organisationId: "org-8", mechanism: "Policy change", checked: true, description: "Research findings cited in a draft interstate coordination framework." },
];

export function getSustainabilityByOrg(organisationId: string): SustainabilityMechanism[] {
  return sustainabilityMechanisms.filter((s) => s.organisationId === organisationId);
}

export function allMechanismsFor(organisationId: string): SustainabilityMechanism[] {
  const existing = getSustainabilityByOrg(organisationId);
  return SUSTAINABILITY_MECHANISMS.map(
    (mechanism) =>
      existing.find((e) => e.mechanism === mechanism) ?? {
        id: `sus-${organisationId}-${mechanism}`,
        organisationId,
        mechanism,
        checked: false,
      }
  );
}

/**
 * "Top mechanisms" display counts — how many projects/instances across the
 * relevant scope report each mechanism. Authored directly (not derived by
 * summing the checklist above, which only models one representative row
 * per org) so both reference screenshots' numbers reproduce exactly.
 */
export const PORTFOLIO_TOP_MECHANISMS: { mechanism: SustainabilityMechanismName; count: number }[] = [
  { mechanism: "Community-owned structures", count: 12 },
  { mechanism: "Capacity building", count: 10 },
  { mechanism: "Policy change", count: 6 },
  { mechanism: "Institutional ownership transfer", count: 6 },
  { mechanism: "Revenue / cost-recovery model", count: 4 },
];

export const WCT_TOP_MECHANISMS: { mechanism: SustainabilityMechanismName; count: number }[] = [
  { mechanism: "Community-owned structures", count: 4 },
  { mechanism: "Capacity building", count: 3 },
  { mechanism: "Institutional ownership transfer", count: 2 },
  { mechanism: "Policy change", count: 2 },
  { mechanism: "Revenue / cost-recovery model", count: 1 },
];
