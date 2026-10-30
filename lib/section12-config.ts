/**
 * Field definitions for Section 12, replicated from the client-supplied
 * prototype (section12_mrs_form_prototype.html). Kept as plain data here
 * (not in the form schema) since these drive bespoke nested components,
 * not the generic repeatable-table renderer.
 */

export type S12FieldType = "text" | "number" | "date" | "url" | "textarea" | "select";

export interface S12FieldDef {
  label: string;
  type: S12FieldType;
  options?: string[];
}

export interface MechanismDef {
  name: string;
  fields: S12FieldDef[];
}

export const MECHANISM_DEFS: MechanismDef[] = [
  {
    name: "Exit Strategy Timeline",
    fields: [
      { label: "Planned project/intervention end date", type: "date" },
      { label: "Exit start date", type: "date" },
      { label: "Exit completion date", type: "date" },
      { label: "Key transition milestones completed", type: "textarea" },
      { label: "Responsible stakeholder after exit", type: "text" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Institutional Ownership Transfer",
    fields: [
      { label: "Planned end date", type: "date" },
      { label: "Exit start date", type: "date" },
      { label: "Exit completion date", type: "date" },
      { label: "Key transition milestones completed", type: "textarea" },
      { label: "Responsible stakeholder after exit", type: "text" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Community-owned structures established",
    fields: [
      { label: "Structure(s) established", type: "textarea" },
      { label: "Number of structures", type: "number" },
      { label: "Date(s) of establishment", type: "date" },
      { label: "Members responsible for functionality", type: "textarea" },
      { label: "Roles and responsibilities transferred", type: "textarea" },
      { label: "Functionality status", type: "select", options: ["Functional", "Partly functional", "Not functional", "Not assessed"] },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Capacity-Building for Local Stakeholders",
    fields: [
      { label: "Stakeholder group trained", type: "text" },
      { label: "Number of individuals trained", type: "number" },
      { label: "Skills/knowledge covered in training", type: "textarea" },
      { label: "Capacity assessment conducted?", type: "select", options: ["Yes", "No", "Not applicable"] },
      { label: "Post-training competency level", type: "textarea" },
      { label: "Follow-up support planned", type: "textarea" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Alternative revenue or cost-recovery model",
    fields: [
      { label: "Revenue model", type: "textarea" },
      { label: "Primary source of revenue", type: "text" },
      { label: "Estimated annual revenue", type: "number" },
      { label: "Estimated annual operating cost", type: "number" },
      { label: "Expected financial sustainability period", type: "text" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Policy change achieved that embeds the change",
    fields: [
      { label: "Policy/guideline/resolution name", type: "text" },
      { label: "Level of implementation", type: "select", options: ["Local", "District", "State", "National", "International", "Other"] },
      { label: "Date adopted", type: "date" },
      { label: "Implementing agency", type: "text" },
      { label: "Scope of implementation", type: "textarea" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Ecological threshold crossed — natural system now self-sustaining",
    fields: [
      { label: "Ecological asset restored", type: "text" },
      { label: "Ecological objectives achieved", type: "textarea" },
      { label: "Key ecological indicators demonstrating recovery", type: "textarea" },
      { label: "Threshold criteria compared with baseline data", type: "textarea" },
      { label: "Evidence of ecosystem functioning without continued project intervention", type: "textarea" },
      { label: "Monitoring period after intervention", type: "text" },
      { label: "Method of verification", type: "textarea" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Long-Term Maintenance Strategies",
    fields: [
      { label: "Asset/system maintained", type: "text" },
      { label: "Maintenance agency", type: "text" },
      { label: "Maintenance frequency", type: "text" },
      { label: "Annual maintenance budget", type: "number" },
      { label: "Funding source", type: "text" },
      { label: "Monitoring mechanism", type: "textarea" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
  {
    name: "Other mechanism",
    fields: [
      { label: "Mechanism name", type: "text" },
      { label: "Description", type: "textarea" },
      { label: "Evidence URL", type: "url" },
      { label: "Evidence note / file name", type: "text" },
    ],
  },
];

export const RISK_PROMPTS = [
  "What is the biggest risk that could affect the long-term sustainability of your project or its outcomes and impact?",
  "What were operational challenges (e.g., staffing, systems, or organisational capacity) in the past year that affected implementation? And how were they mitigated?",
  "Were there any financial risks, such as limited future funding or revenue generation?",
  "Were there any partnership or stakeholder-related risks, such as reduced government, community, or partner engagement?",
  "Were there any resource-related risks, such as shortages of skilled personnel, raw materials, or infrastructure?",
  "Were there any policy, regulatory, environmental, or market changes that affected the project's success or sustainability?",
];

/** Short category labels for the dashboard's risk register — one per RISK_PROMPTS entry, same order. */
export const RISK_CATEGORY_LABELS = ["Sustainability", "Operational", "Financial", "Partnership / Stakeholder", "Resource", "Policy, Regulatory, Environmental or Market"];

export const S12_WORD_LIMIT = 300;

export interface MechanismEntry {
  checked: boolean;
  fields: Record<string, string>;
  why: string;
  remark: string;
}

export interface SustainabilityProjectValue {
  name: string;
  mechanisms: MechanismEntry[];
  remark: string;
}

export interface ScalingRecordValue {
  project: string;
  potential: string;
  geographies: string;
  audienceSize: string;
  timing: string;
  challenges: string;
  adaptation: string;
  remark: string;
}

export interface ConvergenceRecordValue {
  project: string;
  government: string;
  goals: string;
  evidenceUrl: string;
  evidenceNote: string;
  remark: string;
}

export interface RiskRow {
  faced: string;
  mitigation: string;
  effect: string;
  status: string;
  remark: string;
}

export interface RiskProjectValue {
  project: string;
  rows: RiskRow[];
  remark: string;
}

export function emptySustainabilityProject(): SustainabilityProjectValue {
  return {
    name: "",
    mechanisms: MECHANISM_DEFS.map(() => ({ checked: false, fields: {}, why: "", remark: "" })),
    remark: "",
  };
}

export function emptyScalingRecord(): ScalingRecordValue {
  return { project: "", potential: "", geographies: "", audienceSize: "", timing: "", challenges: "", adaptation: "", remark: "" };
}

export function emptyConvergenceRecord(): ConvergenceRecordValue {
  return { project: "", government: "", goals: "", evidenceUrl: "", evidenceNote: "", remark: "" };
}

export function emptyRiskProject(): RiskProjectValue {
  return { project: "", rows: RISK_PROMPTS.map(() => ({ faced: "", mitigation: "", effect: "", status: "", remark: "" })), remark: "" };
}
