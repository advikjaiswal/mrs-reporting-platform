import type {
  Organisation,
  OutputIndicator,
  OutcomeIndicator,
  ImpactStatement,
  FinancialLine,
  SdgAlignment,
  SustainabilityMechanism,
  Risk,
  OutcomeCategory,
  ImpactLevel,
  FinancialCategory,
  SustainabilityMechanismName,
} from "@/types";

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
  const a1 = answers.a1 ?? {};
  const a2 = answers.a2 ?? {};
  const a3 = answers.a3 ?? {};
  const a4 = answers.a4 ?? {};
  const a7 = answers.a7 ?? {}; // Sustainability, Scaling, Convergence & Risk
  const a13 = answers.a13 ?? {}; // SDG Alignment
  const a14 = answers.a14 ?? {}; // MCA Compliance

  const outputRows = rows(a3.outputs);
  const outputIndicators: OutputIndicator[] = outputRows
    .filter((r) => r.indicator?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-output-${i}`,
      organisationId: baseOrg.id,
      programmeId: "",
      indicator: str(r.indicator),
      stakeholderType: str(r.stakeholderType),
      beneficiaryCount: num(r.beneficiaryCount),
      annualTarget: num(r.annualTarget),
      annualActual: num(r.annualActual),
      remarks: str(r.remarks) || undefined,
    }));

  const outcomeRows = rows(a4.outcomes);
  const outcomeIndicators: OutcomeIndicator[] = outcomeRows
    .filter((r) => r.outcomeObserved?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-outcome-${i}`,
      organisationId: baseOrg.id,
      programmeId: "",
      category: (str(r.category) || "Practices") as OutcomeCategory,
      outcomeObserved: str(r.outcomeObserved),
      stakeholderType: str(r.stakeholderType),
      beneficiaryCount: num(r.beneficiaryCount),
      target: num(r.target),
      actual: num(r.actual),
      evidence: str(r.evidence) || undefined,
    }));

  const impactRows = rows(a4.impact);
  const impactStatements: ImpactStatement[] = impactRows
    .filter((r) => r.statement?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-impact-${i}`,
      organisationId: baseOrg.id,
      kind: (str(r.kind) === "Observed" ? "Observed" : "Anticipated") as "Observed" | "Anticipated",
      level: (str(r.level) || "Community") as ImpactLevel,
      stakeholderType: str(r.stakeholderType),
      beneficiaryCount: num(r.beneficiaryCount),
      statement: str(r.statement),
      evidence: str(r.evidence) || undefined,
    }));

  const expenditureRows = rows(a2.expenditure);
  const financialLines: FinancialLine[] = expenditureRows
    .filter((r) => r.category?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-fin-${i}`,
      organisationId: baseOrg.id,
      fyYear: str(a1.grantYear) || baseOrg.reportingYear,
      category: str(r.category) as FinancialCategory,
      budgeted: num(r.budgeted),
      actual: num(r.actual),
    }));

  const sdgRows = rows(a13.sdgRows);
  const sdgAlignments: SdgAlignment[] = sdgRows
    .filter((r) => r.sdgGoal?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-sdg-${i}`,
      organisationId: baseOrg.id,
      sdgNumber: parseInt(str(r.sdgGoal), 10) || 0,
      relevantTarget: str(r.relevantTarget),
      contribution: str(r.contribution),
    }));

  const mechanismRows = rows(a7.sustainabilityMechanisms);
  const sustainabilityMechanisms: SustainabilityMechanism[] = mechanismRows
    .filter((r) => r.mechanism?.trim() && r.checked === "true")
    .map((r, i) => ({
      id: `${baseOrg.id}-live-mech-${i}`,
      organisationId: baseOrg.id,
      mechanism: str(r.mechanism) as SustainabilityMechanismName,
      checked: true,
      description: str(r.description) || undefined,
    }));

  const riskRows = rows(a7.risks);
  const risks: Risk[] = riskRows
    .filter((r) => r.riskFaced?.trim())
    .map((r, i) => ({
      id: `${baseOrg.id}-live-risk-${i}`,
      organisationId: baseOrg.id,
      riskType: str(r.riskType),
      riskFaced: str(r.riskFaced),
      mitigation: str(r.mitigation),
      effect: str(r.effect),
      likelihood: (str(r.likelihood) || "Medium") as "Low" | "Medium" | "High",
      status: (str(r.status) || "Active") as "Resolved" | "Active" | "Emerging",
    }));

  const cumulativeReceived = num(a1.cumulativeGrantReceived) || baseOrg.grant.cumulativeReceived;
  const cumulativeExpenditure = num(a1.cumulativeExpenditure) || baseOrg.grant.cumulativeExpenditure;
  const direct = num(a14.directBeneficiaries) || baseOrg.beneficiaries.direct;
  const indirect = num(a14.indirectBeneficiaries) || baseOrg.beneficiaries.indirect;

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
