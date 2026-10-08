import type { ProgrammeDocument } from "@/types";

export const documents: ProgrammeDocument[] = [
  // Wildlife Conservation Trust — matches the Partner Portal reference screenshot exactly
  { id: "doc-1", organisationId: "org-1", name: "Utilisation Certificate 2025–26", section: "Financials", documentType: "Financial document", uploadedOn: "12 Apr 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-2", organisationId: "org-1", name: "Community Consultation Report", section: "Outputs", documentType: "Supporting evidence", uploadedOn: "28 Mar 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-3", organisationId: "org-1", name: "Impact Assessment Summary", section: "Outcomes & Impact", documentType: "Impact assessment report", uploadedOn: "20 Mar 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-4", organisationId: "org-1", name: "Annual Grove Post", section: "Annual Narrative", documentType: "Other programme document", uploadedOn: "15 Apr 2026", uploadedBy: "Partner User", version: "v2" },

  { id: "doc-5", organisationId: "org-2", name: "Utilisation Certificate 2025–26", section: "Financials", documentType: "Financial document", uploadedOn: "10 Apr 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-6", organisationId: "org-2", name: "External Audit Report FY25–26", section: "Grant Metadata", documentType: "Audit report", uploadedOn: "2 Apr 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-7", organisationId: "org-3", name: "Mangrove Plot Survey Photos", section: "Outputs", documentType: "Image", uploadedOn: "18 Mar 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-8", organisationId: "org-4", name: "Utilisation Certificate 2025–26", section: "Financials", documentType: "Financial document", uploadedOn: "8 Apr 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-9", organisationId: "org-6", name: "Learning Assessment Dataset", section: "Outcomes & Impact", documentType: "Supporting evidence", uploadedOn: "25 Mar 2026", uploadedBy: "Partner User", version: "v1" },
  { id: "doc-10", organisationId: "org-8", name: "Policy Brief Series — River Basin Q4", section: "Outcomes & Impact", documentType: "Other programme document", uploadedOn: "5 Apr 2026", uploadedBy: "Partner User", version: "v1" },
];

export function getDocumentsByOrg(organisationId: string): ProgrammeDocument[] {
  return documents.filter((d) => d.organisationId === organisationId);
}
