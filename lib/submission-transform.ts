import type {
  Organisation,
  OutputIndicator,
  OutcomeIndicator,
  ImpactStatement,
  FinancialLine,
  SdgAlignment,
  SustainabilityMechanism,
  Risk,
  ImpactLevel,
  FinancialCategory,
  SustainabilityMechanismName,
} from "@/types";
import { MECHANISM_DEFS, RISK_CATEGORY_LABELS, type SustainabilityProjectValue, type RiskProjectValue } from "./section12-config";

type SectionAnswers = Record<string, unknown>;
type AllAnswers = Record<string, SectionAnswers>;
type Row = Record<string, string>;

function num(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : 0;
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function rows(v: unknown): Row[] {
  return Array.isArray(v) ? (v as Row[]) : [];
}

function pct(actual: number, target: number): number {
  if (target <= 0) return 0;
  return Math.round((actual / target) * 100);
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * The Annual Report form's expenditure-category and sustainability-mechanism
 * dropdown options are the exact wording from the approved template, which
 * differs slightly from the internal chart category/mechanism labels used
 * elsewhere in this app's (pre-existing) seed data. These maps normalize
 * form answers onto the internal labels purely so charts keep working —
 * they do not change anything the grantee sees in the form.
 */
const CATEGORY_MAP: Record<string, string> = {
  "Personnel / Salaries": "Personnel & Salaries",
  "Overheads (max 5% per grant agreement)": "Overheads",
};
function normalizeCategory(v: string): FinancialCategory {
  return (CATEGORY_MAP[v] ?? v) as FinancialCategory;
}

const MECHANISM_MAP: Record<string, string> = {
  "Exit Strategy Timeline": "Exit strategy",
  "Institutional Ownership Transfer": "Institutional ownership transfer",
  "Community-owned structures established": "Community-owned structures",
  "Capacity-Building for Local Stakeholders": "Capacity building",
  "Alternative revenue or cost-recovery model": "Revenue / cost-recovery model",
  "Policy change achieved that embeds the change": "Policy change",
  "Ecological threshold crossed — natural system now self-sustaining": "Ecological self-sustainability",
  "Long-Term Maintenance Strategies": "Long-term maintenance",
  "Other mechanism": "Other",
};
function normalizeMechanism(v: string): SustainabilityMechanismName {
  return (MECHANISM_MAP[v] ?? v) as SustainabilityMechanismName;
}

export interface SubmissionOverride {
  org: Partial<Organisation>;
  outputIndicators: OutputIndicator[];
  outcomeIndicators: OutcomeIndicator[];
  impactStatements: ImpactStatement[];
  financialLines: FinancialLine[];
  sdgAlignments: SdgAlignment[];
  sustainabilityMechanisms: SustainabilityMechanism[];
  risks: Risk[];
}

/** True once the submission has enough real content to be worth overriding the seed data with. */
export function hasMeaningfulSubmission(answers: AllAnswers | null): boolean {
  if (!answers) return false;
  return Object.values(answers).some((section) => Object.values(section ?? {}).some((v) => (typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : Boolean(v))));
}

export function buildSubmissionOverride(baseOrg: Organisation, answers: AllAnswers): SubmissionOverride {
  const a1 = answers.a1 ?? {}; // Grantee Details
  const a2 = answers.a2 ?? {}; // Annual Financial Statement
  const a4 = answers.a4 ?? {}; // Output Summary
  const a5 = answers.a5 ?? {}; // Outcomes Summary
  const a6 = answers.a6 ?? {}; // Impact Summary
  const a12 = answers.a12 ?? {}; // Sustainability, Scaling, Convergence & Risk Mitigation Narrative
  const a14 = answers.a14 ?? {}; // SDG Alignment

  const outputRows = rows(a4.outputs);
  const outputIndicators: OutputIndicator[] = outputRows
    .filter((r) => r.indicator?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-output-${i}`,
      organisationId: baseOrg.id,
      programmeId: "",
      indicator: str(r.indicator),
      stakeholderType: str(r.stakeholderType),
      beneficiaryCount: num(r.stakeholderCount),
      annualTarget: num(r.annualTarget),
      annualActual: num(r.annualActual),
      remarks: str(r.remarks) || undefined,
    }));

  const outcomeRows = rows(a5.outcomes);
  const outcomeIndicators: OutcomeIndicator[] = outcomeRows
    .filter((r) => r.outcomesObserved?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-outcome-${i}`,
      organisationId: baseOrg.id,
      programmeId: "",
      category: "Practices",
      outcomeObserved: str(r.outcomesObserved),
      stakeholderType: str(r.stakeholderType),
      beneficiaryCount: num(r.stakeholderCount),
      target: num(r.annualTarget),
      actual: num(r.annualActual),
      evidence: str(r.evidence) || undefined,
    }));

  const impactLevels: { key: string; level: ImpactLevel }[] = [
    { key: "impactCommunity", level: "Community" },
    { key: "impactDistrict", level: "District" },
    { key: "impactState", level: "State/National" },
    { key: "impactPolicy", level: "Policy" },
  ];
  const impactStatements: ImpactStatement[] = [];
  for (const { key, level } of impactLevels) {
    rows(a6[key]).forEach((r, i) => {
      const stakeholderType = str(r.stakeholderType);
      const beneficiaryCount = num(r.stakeholderCount);
      const evidence = str(r.evidence) || undefined;
      if (str(r.impactAnticipated).trim()) {
        impactStatements.push({
          id: `${baseOrg.id}-live-impact-${key}-${i}-anticipated`,
          organisationId: baseOrg.id,
          kind: "Anticipated",
          level,
          stakeholderType,
          beneficiaryCount,
          statement: str(r.impactAnticipated),
          evidence,
        });
      }
      if (str(r.impactObserved).trim()) {
        impactStatements.push({
          id: `${baseOrg.id}-live-impact-${key}-${i}-observed`,
          organisationId: baseOrg.id,
          kind: "Observed",
          level,
          stakeholderType,
          beneficiaryCount,
          statement: str(r.impactObserved),
          evidence,
        });
      }
    });
  }

  const expenditureRows = rows(a2.expenditure);
  const financialLines: FinancialLine[] = expenditureRows
    .filter((r) => r.category?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-fin-${i}`,
      organisationId: baseOrg.id,
      fyYear: str(a1.grantYear) || baseOrg.reportingYear,
      category: normalizeCategory(str(r.category)),
      budgeted: num(r.budgeted),
      actual: num(r.actual),
    }));

  const sdgRows = rows(a14.sdgRows);
  const sdgAlignments: SdgAlignment[] = sdgRows
    .filter((r) => r.sdgGoal?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-sdg-${i}`,
      organisationId: baseOrg.id,
      sdgNumber: parseInt(str(r.sdgGoal), 10) || 0,
      relevantTarget: str(r.relevantTarget),
      contribution: str(r.contribution),
    }));

  const sustainabilityProjects = Array.isArray(a12.sustainabilityProjects) ? (a12.sustainabilityProjects as SustainabilityProjectValue[]) : [];
  const sustainabilityMechanisms: SustainabilityMechanism[] = [];
  sustainabilityProjects.forEach((project, pi) => {
    (project.mechanisms ?? []).forEach((entry, mi) => {
      if (!entry.checked) return;
      const def = MECHANISM_DEFS[mi];
      if (!def) return;
      sustainabilityMechanisms.push({
        id: `${baseOrg.id}-live-mech-${pi}-${mi}`,
        organisationId: baseOrg.id,
        mechanism: normalizeMechanism(def.name),
        checked: true,
        description: str(entry.remark) || project.name || undefined,
      });
    });
  });

  const riskProjects = Array.isArray(a12.riskProjects) ? (a12.riskProjects as RiskProjectValue[]) : [];
  const risks: Risk[] = [];
  riskProjects.forEach((project, pi) => {
    (project.rows ?? []).forEach((row, ri) => {
      if (!row.faced?.trim()) return;
      risks.push({
        id: `${baseOrg.id}-live-risk-${pi}-${ri}`,
        organisationId: baseOrg.id,
        riskType: RISK_CATEGORY_LABELS[ri] ?? "Other",
        riskFaced: row.faced,
        mitigation: row.mitigation,
        effect: row.effect,
        likelihood: "Medium" as const,
        status: (row.status || "Active") as "Resolved" | "Active" | "Emerging",
      });
    });
  });

  const cumulativeReceived = num(a1.cumulativeGrantReceived) || baseOrg.grant.cumulativeReceived;
  const cumulativeExpenditure = num(a1.cumulativeExpenditure) || baseOrg.grant.cumulativeExpenditure;
  const direct = num(a4.totalDirectBeneficiaries) || baseOrg.beneficiaries.direct;
  const indirect = num(a4.totalIndirectBeneficiaries) || baseOrg.beneficiaries.indirect;

  const outputPct = outputIndicators.length > 0 ? average(outputIndicators.map((o) => pct(o.annualActual, o.annualTarget))) : baseOrg.achievement.outputPct;
  const outcomePct = outcomeIndicators.length > 0 ? average(outcomeIndicators.map((o) => pct(o.actual, o.target))) : baseOrg.achievement.outcomePct;

  const observed = impactStatements.filter((i) => i.kind === "Observed").length;
  const emerging = impactStatements.filter((i) => i.kind === "Anticipated").length;

  const org: Partial<Organisation> = {
    grant: { cumulativeReceived, cumulativeExpenditure },
    beneficiaries: { direct, indirect },
    achievement: { outputPct, outcomePct },
    outputRollup: outputIndicators.length > 0 ? { totalTargets: outputIndicators.length, achieved: outputIndicators.filter((o) => o.annualActual >= o.annualTarget).length } : baseOrg.outputRollup,
    outcomeRollup: outcomeIndicators.length > 0 ? { totalIndicators: outcomeIndicators.length, achieved: outcomeIndicators.filter((o) => o.actual >= o.target).length } : baseOrg.outcomeRollup,
    impactStatements: impactStatements.length > 0 ? { observed, emerging } : baseOrg.impactStatements,
  };

  return { org, outputIndicators, outcomeIndicators, impactStatements, financialLines, sdgAlignments, sustainabilityMechanisms, risks };
}
