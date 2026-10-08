import type { ThematicArea } from "@/types";

/** Short axis-friendly labels — the full thematic area names are too long for a 4-category chart axis. */
export const SHORT_THEME_LABEL: Record<ThematicArea, string> = {
  "Conservation & Restoration": "Conservation",
  Livelihoods: "Livelihoods",
  Education: "Education",
  "Policy & Research": "Policy",
  Other: "Other",
};
