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
