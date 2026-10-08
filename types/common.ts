export type ThematicArea =
  | "Conservation & Restoration"
  | "Livelihoods"
  | "Education"
  | "Policy & Research"
  | "Other";

export const THEMATIC_AREAS: ThematicArea[] = [
  "Conservation & Restoration",
  "Livelihoods",
  "Education",
  "Policy & Research",
  "Other",
];

export type SubmissionStatus = "Submitted" | "In Progress" | "Not Started";

export type ProjectStatus = "Ongoing" | "Completed" | "Extended";

export type ImpactLevel = "Community" | "District" | "State/National" | "Policy";

export type Likelihood = "Low" | "Medium" | "High";

export interface Evidence {
  note: string;
}
