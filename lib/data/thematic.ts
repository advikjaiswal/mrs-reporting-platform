import type { ThematicArea as PrismaThematicArea } from "@prisma/client";
import type { ThematicArea } from "@/types/common";

export const THEMATIC_TO_DISPLAY: Record<PrismaThematicArea, ThematicArea> = {
  CONSERVATION_RESTORATION: "Conservation & Restoration",
  LIVELIHOODS: "Livelihoods",
  EDUCATION: "Education",
  POLICY_RESEARCH: "Policy & Research",
  OTHER: "Other",
};

export const DISPLAY_TO_THEMATIC: Record<ThematicArea, PrismaThematicArea> = {
  "Conservation & Restoration": "CONSERVATION_RESTORATION",
  Livelihoods: "LIVELIHOODS",
  Education: "EDUCATION",
  "Policy & Research": "POLICY_RESEARCH",
  Other: "OTHER",
};

export function initialsFor(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
