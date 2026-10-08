import type { SdgAlignment } from "@/types";

/**
 * Individual SDG-alignment rows (one org/programme can align with several
 * SDGs, each its own repeatable row per the Annual Report form's Section
 * 8). Wildlife Conservation Trust's 9 rows across 5 distinct SDGs match the
 * Partner Portal reference screenshot's donut exactly (SDG 13 x3, SDG 15
 * x3, SDG 4/8/17 x1 each — "5 SDGs" at centre = count of distinct goals,
 * not the row count).
 */
export const sdgAlignments: SdgAlignment[] = [
  { id: "sdg-1", organisationId: "org-1", sdgNumber: 13, relevantTarget: "13.1 — Strengthen resilience to climate-related hazards", contribution: "Restored canopy cover improves local climate resilience for forest-fringe farms." },
  { id: "sdg-2", organisationId: "org-1", sdgNumber: 13, relevantTarget: "13.3 — Improve capacity on climate adaptation", contribution: "Community patrol training includes climate-adaptive land stewardship practices." },
  { id: "sdg-3", organisationId: "org-1", sdgNumber: 15, relevantTarget: "15.1 — Ensure conservation of terrestrial ecosystems", contribution: "Habitat restoration directly protects forest ecosystem integrity in both districts." },
  { id: "sdg-4", organisationId: "org-1", sdgNumber: 15, relevantTarget: "15.5 — Reduce degradation of natural habitats", contribution: "Buffer-zone grazing rotation reduces pressure on native vegetation." },
  { id: "sdg-5", organisationId: "org-1", sdgNumber: 4, relevantTarget: "4.7 — Education for sustainable development", contribution: "Awareness sessions build ecological literacy among village residents." },
  { id: "sdg-6", organisationId: "org-1", sdgNumber: 13, relevantTarget: "13.2 — Integrate climate measures into planning", contribution: "District forest division referenced project data in its working-plan revision." },
  { id: "sdg-7", organisationId: "org-1", sdgNumber: 15, relevantTarget: "15.7 — End poaching and trafficking of protected species", contribution: "Camera-trap network supports anti-poaching monitoring across both sites." },
  { id: "sdg-8", organisationId: "org-1", sdgNumber: 8, relevantTarget: "8.9 — Promote sustainable tourism", contribution: "Community-run nursery sales model builds toward a cost-recovery tourism pilot." },
  { id: "sdg-9", organisationId: "org-1", sdgNumber: 17, relevantTarget: "17.17 — Encourage effective partnerships", contribution: "Joint patrol agreements formalise community–forest department collaboration." },

  // A representative row for each remaining org
  { id: "sdg-10", organisationId: "org-2", sdgNumber: 15, relevantTarget: "15.4 — Conserve mountain ecosystems", contribution: "Alpine meadow protection safeguards high-altitude biodiversity." },
  { id: "sdg-11", organisationId: "org-3", sdgNumber: 14, relevantTarget: "14.2 — Sustainably manage coastal ecosystems", contribution: "Mangrove restoration directly protects coastal marine habitat." },
  { id: "sdg-12", organisationId: "org-4", sdgNumber: 1, relevantTarget: "1.4 — Equal rights to economic resources", contribution: "Women's collectives improve access to income-generating assets." },
  { id: "sdg-13", organisationId: "org-5", sdgNumber: 2, relevantTarget: "2.4 — Sustainable food production systems", contribution: "Drought-resilient cropping improves smallholder food security." },
  { id: "sdg-14", organisationId: "org-6", sdgNumber: 4, relevantTarget: "4.1 — Free, equitable quality primary education", contribution: "Bridge classes mainstream out-of-school children into grade-level learning." },
  { id: "sdg-15", organisationId: "org-7", sdgNumber: 4, relevantTarget: "4.a — Build inclusive learning environments", contribution: "Digital kits and renovated classrooms improve learning conditions." },
  { id: "sdg-16", organisationId: "org-8", sdgNumber: 6, relevantTarget: "6.5 — Implement integrated water resource management", contribution: "River monitoring data informs basin-level water management planning." },
];

export function getSdgByOrg(organisationId: string): SdgAlignment[] {
  return sdgAlignments.filter((s) => s.organisationId === organisationId);
}

export function sdgBreakdown(organisationId: string): { sdgNumber: number; count: number }[] {
  const rows = getSdgByOrg(organisationId);
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(r.sdgNumber, (counts.get(r.sdgNumber) ?? 0) + 1);
  return [...counts.entries()].map(([sdgNumber, count]) => ({ sdgNumber, count })).sort((a, b) => b.count - a.count);
}

/**
 * Portfolio-wide "programmes by primary SDG" — one count per programme
 * (not per alignment row), authored to match the Portfolio Overview
 * reference screenshot exactly (8/6/4/3/3, summing to all 24 programmes).
 */
export const PORTFOLIO_SDG_BREAKDOWN: { sdgNumber: number; count: number }[] = [
  { sdgNumber: 13, count: 8 },
  { sdgNumber: 15, count: 6 },
  { sdgNumber: 4, count: 4 },
  { sdgNumber: 3, count: 3 },
  { sdgNumber: 6, count: 3 },
];
