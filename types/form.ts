export type FormFieldType =
  | "text"
  | "number"
  | "currency"
  | "date"
  | "dropdown"
  | "multiselect"
  | "radio"
  | "checkbox"
  | "longtext"
  | "file"
  | "evidence"
  | "variance"
  | "repeatable"
  | "sustainabilityProjects"
  | "scalingRecords"
  | "convergenceRecords"
  | "riskProjects";

export interface FormFieldColumn {
  id: string;
  label: string;
  type: Exclude<FormFieldType, "repeatable" | "file">;
  options?: string[];
  helpText?: string;
  /** Dropdown-only: option value(s) — e.g. "Other"/"Others" — that reveal an inline
   *  "please specify" text box in the same cell, stored under `${id}Other` in that row. */
  otherTrigger?: string[];
}

export interface FormField {
  id: string;
  label: string;
  helpText?: string;
  required?: boolean;
  mcaMandatory?: boolean;
  type: FormFieldType;
  options?: string[];
  wordLimit?: number;
  columns?: FormFieldColumn[]; // for type: "repeatable"
  conditionalOn?: { fieldId: string; equals: string };
  /** PRD §7.1/checklist §1 — only visible to grantees whose computed tier (from a1.cumulativeGrantReceived) is in this list. Omit for "every tier". */
  tierGate?: ("A" | "B" | "C")[];
  /** Explicit "1l.1"-style sub-number, for a question split out of what was previously one
   *  auto-lettered field. Used verbatim as the number prefix instead of the computed letter,
   *  and does not consume a letter slot — the next auto-lettered field continues exactly
   *  where it would have if this field didn't exist. */
  numberOverride?: string;
  /** Only meaningful alongside numberOverride. Defaults to true — an overridden field still
   *  occupies its original sequential position (it's just a custom label for "the next field
   *  in sequence"), so the letter counter still advances past it. Set false only for a field
   *  genuinely INSERTED alongside another override without disturbing the surrounding
   *  lettering at all (e.g. "1l.2" added right after "1l.1" — together they replace what was
   *  previously one single lettered field, so only the first of the pair should advance the
   *  counter). */
  consumesLetterSlot?: boolean;
}

export type SectionStatus = "Completed" | "Partial" | "Pending" | "Error";

export interface FormSection {
  id: string;
  order: number;
  code: string; // "A1"
  title: string;
  description?: string;
  legalBasis?: string;
  core?: boolean;
  mcaMandatory?: boolean;
  fields: FormField[];
}

export interface FormGuidanceEntry {
  sectionId: string;
  fieldId?: string;
  whatToInclude?: string[];
  whatNotToInclude?: string[];
  wordLimit?: number;
  requiredEvidence?: string[];
  definitions?: { term: string; definition: string }[];
}
