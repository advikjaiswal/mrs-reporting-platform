import { prisma } from "@/lib/db/client";
import { orgScopeWhere, type AppUser } from "@/lib/authz/scope";
import { tierForGrant, type GranteeTier } from "./tier";
import { RISK_CATEGORY_LABELS, MECHANISM_DEFS, type SustainabilityProjectValue, type ScalingRecordValue, type ConvergenceRecordValue, type RiskProjectValue } from "@/lib/section12-config";
import { getActiveSchemaVersion, sectionKeyFromCode } from "./forms";

/**
 * The real data backbone for the 14-section Impact Dashboard. Every row here traces back to
 * an actual submitted answer — nothing is fabricated to fill a chart. A section the grantee
 * never filled in simply contributes no rows; callers render an honest empty state, never a
 * placeholder number. One row type per section, all keyed by organisationId/orgName/orgSlug
 * so the same row set serves both a single-org detail view (filter to one org) and the
 * portfolio-wide view (aggregate across all RBAC-scoped orgs) without two parallel code paths.
 */

type Row = Record<string, string>;
function rows(v: unknown): Row[] {
  return Array.isArray(v) ? (v as Row[]) : [];
}
function num(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : 0;
}
function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}
function record(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export interface OrgRef {
  orgId: string;
  orgSlug: string;
  orgName: string;
  thematicAreas: string[];
  states: string[];
  grantType: string;
  projectStatus: string;
  tier: GranteeTier;
  submissionStatus: "Submitted" | "In Progress" | "Not Started";
  /** Section 1's own authoritative cumulative figures — NOT the same as summing Section 2's
   *  receipts/expenditure repeatable tables, which a grantee may fill in with a different
   *  (more granular, category-level) breakdown, partially, or not at all. Use these for any
   *  headline "grant size"/"expenditure" figure; use the Section 2 rows only for the
   *  category-level breakdown charts. */
  cumulativeGrantReceived: number;
  cumulativeExpenditure: number;
  /** Null when the org hasn't started a submission yet — "Download full report" controls
   *  hide themselves rather than linking to nothing. */
  submissionId: string | null;
}

/** Client follow-up items 5/6 — "unable to see/access documents attached... on the
 *  dashboard." One row per real Attachment (Appendix and every other section alike —
 *  Attachment.sectionId isn't special-cased), reusing the exact fields the dedicated
 *  Documents page already renders through AttachmentActions. */
export interface DocumentRow extends OrgRef {
  attachmentId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sectionId: string;
  sectionLabel: string;
  documentType: string;
  uploadedByName: string;
  uploadedAt: string;
}

/** Client follow-up item 8 — "where do we access any links provided by the grantees."
 *  Evidence-type cells (components/form/fields/evidence-cell.tsx) store either an uploaded
 *  file's /api/attachments URL or a raw pasted hyperlink in the same text value — this finds
 *  the latter, anywhere in a submission's answers, labeled by the section/question it came
 *  from. */
export interface LinkRow extends OrgRef {
  url: string;
  sectionId: string;
  sectionLabel: string;
  fieldLabel: string;
}

const GRANTEE_LINK_RE = /^https?:\/\//i;
function isGranteeLink(v: string): boolean {
  return GRANTEE_LINK_RE.test(v) && !v.includes("/api/attachments");
}
function collectLinks(value: unknown, found: string[]) {
  if (typeof value === "string") {
    if (isGranteeLink(value)) found.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectLinks(item, found);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectLinks(v, found);
  }
}

export interface FinancialRow extends OrgRef {
  category: string;
  budgeted: number;
  actual: number;
  kind: "receipt" | "expenditure";
}
export interface OtherFunderRow extends OrgRef {
  funderName: string;
  amount: number;
  purpose: string;
}
export interface ProjectRow extends OrgRef {
  name: string;
  startDate: string;
  endDate: string;
  state: string;
  district: string;
  gps: { lat: number; lng: number } | null;
  status: string;
}
export interface OutputRow extends OrgRef {
  programme: string;
  indicator: string;
  stakeholderType: string;
  stakeholderCount: number;
  target: number;
  actual: number;
}
export interface OutcomeRow extends OrgRef {
  programme: string;
  indicator: string;
  baseline: string;
  observed: string;
  target: number;
  actual: number;
}
export interface ImpactRow extends OrgRef {
  level: "Community" | "District" | "State/National" | "Policy";
  programme: string;
  kind: "Anticipated" | "Observed";
  statement: string;
}
export interface FeedbackRow extends OrgRef {
  project: string;
  source: string;
  keyFeedback: string;
  howInfluenced: string;
}
export interface FundingRelevanceRow extends OrgRef {
  claim: string;
  whyCritical: string;
  counterfactualNote: string;
}
export interface ChallengeRow extends OrgRef {
  project: string;
  challenge: string;
  impactLevel: "Minor" | "Moderate" | "Significant" | "";
  action: string;
  kind: "Encountered" | "Foreseen";
}
export interface DeviationRow extends OrgRef {
  project: string;
  deviationType: string;
  description: string;
  reason: string;
  rainmatterNotified: string;
}
export interface TheoryOfChangeRow extends OrgRef {
  description: string;
  assumptionsTrue: string;
  assumptionsChallenged: string;
  keyLearning: string;
  doDifferently: string;
  unintendedOutcomes: { outcome: string; sign: "Positive" | "Negative"; response: string }[];
}
export interface SustainabilityRow extends OrgRef {
  project: string;
  mechanism: string;
  functionalityStatus: string;
}
export interface ScalingRow extends OrgRef {
  project: string;
  potential: string;
  geographies: string;
  audienceSize: string;
}
export interface ConvergenceRow extends OrgRef {
  project: string;
  government: string;
  goals: string;
}
export interface RiskRow extends OrgRef {
  project: string;
  category: string;
  faced: string;
  mitigation: string;
  status: "Resolved" | "Active" | "Emerging" | "";
}
export interface CollaborationRow extends OrgRef {
  awareOfOtherGrantees: string;
  inContact: string;
  notes: string;
  keyLearning: string;
}
export interface SdgRow extends OrgRef {
  sdgNumber: number;
  relevantTarget: string;
  contribution: string;
}

export interface ImpactDashboardData {
  orgs: OrgRef[];
  financial: FinancialRow[];
  otherFunders: OtherFunderRow[];
  projects: ProjectRow[];
  outputs: OutputRow[];
  outcomes: OutcomeRow[];
  impact: ImpactRow[];
  feedback: FeedbackRow[];
  fundingRelevance: FundingRelevanceRow[];
  challenges: ChallengeRow[];
  deviations: DeviationRow[];
  theoryOfChange: TheoryOfChangeRow[];
  sustainability: SustainabilityRow[];
  scaling: ScalingRow[];
  convergence: ConvergenceRow[];
  risks: RiskRow[];
  collaboration: CollaborationRow[];
  sdg: SdgRow[];
  documents: DocumentRow[];
  links: LinkRow[];
}

/** "28.6045, 77.2090" or "28.6045,77.2090" — first plausible lat/lng pair found; anything else
 *  (a place name, a GIS tool link) is left as null rather than guessed at. */
function parseGps(raw: string): { lat: number; lng: number } | null {
  const m = raw.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = parseFloat(m[1]);
  const lng = parseFloat(m[2]);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export async function getImpactDashboardData(user: AppUser): Promise<ImpactDashboardData> {
  const prismaOrgs = await prisma.organisation.findMany({ where: orgScopeWhere(user), orderBy: { name: "asc" } });
  const orgIds = prismaOrgs.map((o) => o.id);
  const [submissions, attachments, schema] = await Promise.all([
    prisma.submission.findMany({ where: { organisationId: { in: orgIds } }, orderBy: { updatedAt: "desc" } }),
    prisma.attachment.findMany({ where: { organisationId: { in: orgIds } }, include: { uploadedBy: { select: { name: true } } }, orderBy: { uploadedAt: "desc" } }),
    getActiveSchemaVersion(),
  ]);
  const submissionByOrg = new Map(submissions.map((s) => [s.organisationId, s]));
  const attachmentsByOrg = new Map<string, typeof attachments>();
  for (const a of attachments) {
    const list = attachmentsByOrg.get(a.organisationId) ?? [];
    list.push(a);
    attachmentsByOrg.set(a.organisationId, list);
  }
  const sectionLabelByKey = new Map<string, string>();
  const fieldLabelByKey = new Map<string, Map<string, string>>();
  for (const s of schema?.sections ?? []) {
    const key = sectionKeyFromCode(s.code);
    sectionLabelByKey.set(key, `${s.code}. ${s.title}`);
    fieldLabelByKey.set(key, new Map(s.questions.map((q) => [q.fieldKey, q.label])));
  }

  const data: ImpactDashboardData = {
    orgs: [],
    financial: [],
    otherFunders: [],
    projects: [],
    outputs: [],
    outcomes: [],
    impact: [],
    feedback: [],
    fundingRelevance: [],
    challenges: [],
    deviations: [],
    theoryOfChange: [],
    sustainability: [],
    scaling: [],
    convergence: [],
    risks: [],
    collaboration: [],
    sdg: [],
    documents: [],
    links: [],
  };

  for (const org of prismaOrgs) {
    const submission = submissionByOrg.get(org.id);
    const answers = submission ? record(submission.answers) : {};
    const a1 = record(answers.a1);
    const grantReceived = num(a1.cumulativeGrantReceived);
    const tier = tierForGrant(grantReceived);
    const submissionStatus: OrgRef["submissionStatus"] =
      submission?.status === "SUBMITTED" || submission?.status === "LOCKED" ? "Submitted" : submission ? "In Progress" : "Not Started";

    const ref: OrgRef = {
      orgId: org.id,
      orgSlug: org.slug,
      orgName: org.name,
      thematicAreas: org.thematicAreas,
      states: org.states,
      grantType: str(a1.typeOfFunding) || "Not specified",
      projectStatus: str(a1.projectStatus) || "Not specified",
      tier,
      submissionStatus,
      cumulativeGrantReceived: grantReceived,
      cumulativeExpenditure: num(a1.cumulativeExpenditure),
      submissionId: submission?.id ?? null,
    };
    data.orgs.push(ref);

    for (const a of attachmentsByOrg.get(org.id) ?? []) {
      data.documents.push({
        ...ref,
        attachmentId: a.id,
        filename: a.filename,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        sectionId: a.sectionId,
        sectionLabel: sectionLabelByKey.get(a.sectionId) ?? a.sectionId,
        documentType: a.documentType,
        uploadedByName: a.uploadedBy.name,
        uploadedAt: a.uploadedAt.toISOString(),
      });
    }

    if (!submission) continue; // nothing further to extract — honest empty contribution

    // Grantee-pasted links, anywhere in this submission's answers (item 8) — scanned once
    // per org rather than per section, since a link can live in any evidence-type cell.
    for (const [sectionKey, sectionAnswers] of Object.entries(answers)) {
      if (!sectionAnswers || typeof sectionAnswers !== "object") continue;
      for (const [fieldKey, value] of Object.entries(sectionAnswers as Record<string, unknown>)) {
        const found: string[] = [];
        collectLinks(value, found);
        for (const url of found) {
          data.links.push({
            ...ref,
            url,
            sectionId: sectionKey,
            sectionLabel: sectionLabelByKey.get(sectionKey) ?? sectionKey,
            fieldLabel: fieldLabelByKey.get(sectionKey)?.get(fieldKey) ?? fieldKey,
          });
        }
      }
    }

    // Section 2 — Financial Statement
    const a2 = record(answers.a2);
    for (const r of rows(a2.receipts)) {
      if (!r.category) continue;
      data.financial.push({ ...ref, category: r.category, budgeted: num(r.budgeted), actual: num(r.actual), kind: "receipt" });
    }
    for (const r of rows(a2.expenditure)) {
      if (!r.category) continue;
      data.financial.push({ ...ref, category: r.category, budgeted: num(r.budgeted), actual: num(r.actual), kind: "expenditure" });
    }
    for (const r of rows(a2.otherFunders)) {
      if (!r.funderName) continue;
      data.otherFunders.push({ ...ref, funderName: r.funderName, amount: num(r.amount), purpose: str(r.purpose) });
    }

    // Section 3 — Programme/Project Details
    const a3 = record(answers.a3);
    for (const r of rows(a3.projects)) {
      if (!r.name) continue;
      data.projects.push({ ...ref, name: r.name, startDate: str(r.startDate), endDate: str(r.endDate), state: str(r.state), district: str(r.district), gps: parseGps(str(r.gpsCoordinates)), status: str(r.status) || "Not specified" });
    }

    // Section 4 — Output Summary
    const a4 = record(answers.a4);
    for (const r of rows(a4.outputs)) {
      if (!r.indicator) continue;
      data.outputs.push({ ...ref, programme: str(r.programme), indicator: r.indicator, stakeholderType: str(r.stakeholderType), stakeholderCount: num(r.stakeholderCount), target: num(r.annualTarget), actual: num(r.annualActual) });
    }

    // Section 5 — Outcomes Summary
    const a5 = record(answers.a5);
    for (const r of rows(a5.outcomes)) {
      if (!r.indicator) continue;
      data.outcomes.push({ ...ref, programme: str(r.programme), indicator: r.indicator, baseline: str(r.baseline), observed: str(r.outcomesObserved), target: num(r.annualTarget), actual: num(r.annualActual) });
    }

    // Section 6 — Impact Summary
    const a6 = record(answers.a6);
    const impactLevels: { key: string; level: ImpactRow["level"] }[] = [
      { key: "impactCommunity", level: "Community" },
      { key: "impactDistrict", level: "District" },
      { key: "impactState", level: "State/National" },
      { key: "impactPolicy", level: "Policy" },
    ];
    for (const { key, level } of impactLevels) {
      for (const r of rows(a6[key])) {
        if (str(r.impactAnticipated)) data.impact.push({ ...ref, level, programme: str(r.programme), kind: "Anticipated", statement: r.impactAnticipated });
        if (str(r.impactObserved)) data.impact.push({ ...ref, level, programme: str(r.programme), kind: "Observed", statement: r.impactObserved });
      }
    }

    // Section 7 — Stakeholder & Community Feedback
    const a7 = record(answers.a7);
    for (const r of rows(a7.feedback)) {
      if (!r.keyFeedback) continue;
      data.feedback.push({ ...ref, project: str(r.project), source: str(r.source) || "Not specified", keyFeedback: r.keyFeedback, howInfluenced: str(r.howInfluenced) });
    }

    // Section 8 — Funding Relevance
    const a8 = record(answers.a8);
    for (const r of rows(a8.whatWouldNotHappen)) {
      if (!r.claim) continue;
      data.fundingRelevance.push({ ...ref, claim: r.claim, whyCritical: str(r.whyFundingCritical), counterfactualNote: str(a8.counterfactualNote) });
    }

    // Section 9 — Challenges & Adaptive Management
    const a9 = record(answers.a9);
    for (const r of rows(a9.challengesEncountered)) {
      if (!r.challenge) continue;
      data.challenges.push({ ...ref, project: str(r.project), challenge: r.challenge, impactLevel: (r.impactLevel as ChallengeRow["impactLevel"]) || "", action: str(r.action), kind: "Encountered" });
    }
    for (const r of rows(a9.challengesForeseen)) {
      if (!r.challenge) continue;
      data.challenges.push({ ...ref, project: str(r.project), challenge: r.challenge, impactLevel: (r.impactLevel as ChallengeRow["impactLevel"]) || "", action: str(r.action), kind: "Foreseen" });
    }

    // Section 10 — Deviations from Project Plan
    const a10 = record(answers.a10);
    for (const r of rows(a10.deviations)) {
      if (!r.description && (!r.deviationType || r.deviationType === "None")) continue;
      data.deviations.push({ ...ref, project: str(r.project), deviationType: str(r.deviationType) || "Not specified", description: str(r.description), reason: str(r.reason), rainmatterNotified: str(r.rainmatterNotified) });
    }

    // Section 11 — Theory of Change Assessment
    const a11 = record(answers.a11);
    if (str(a11.theoryOfChangeDescription) || str(a11.assumptionsTrue) || str(a11.assumptionsChallenged)) {
      const unintended = rows(a11.unintendedOutcomes)
        .filter((r) => r.outcome)
        .map((r) => ({ outcome: r.outcome, sign: (r.sign as "Positive" | "Negative") || "Positive", response: str(r.response) }));
      data.theoryOfChange.push({
        ...ref,
        description: str(a11.theoryOfChangeDescription),
        assumptionsTrue: str(a11.assumptionsTrue),
        assumptionsChallenged: str(a11.assumptionsChallenged),
        keyLearning: str(a11.keyLearning),
        doDifferently: str(a11.doDifferently),
        unintendedOutcomes: unintended,
      });
    }

    // Section 12 — Sustainability, Scaling, Convergence & Risk
    const a12 = record(answers.a12);
    const sustainabilityProjects = Array.isArray(a12.sustainabilityProjects) ? (a12.sustainabilityProjects as SustainabilityProjectValue[]) : [];
    for (const project of sustainabilityProjects) {
      // /review finding (deep-dive pass) — a mechanism entry carries no name of its own; it's
      // a parallel array to MECHANISM_DEFS (same index = same mechanism, see
      // emptySustainabilityProject()), the exact pattern already used for risk categories
      // below (RISK_CATEGORY_LABELS[i]). This loop dropped the index and hardcoded the
      // literal string "Mechanism" for every single row — every sustainability mechanism on
      // the Impact Dashboard showed the same meaningless label instead of which mechanism
      // (Exit strategy, Institutional ownership transfer, ...) was actually reported.
      (project.mechanisms ?? []).forEach((entry, i) => {
        if (!entry.checked) return;
        const functionalityStatus = str(entry.fields?.["Functionality status"]) || "Not assessed";
        data.sustainability.push({ ...ref, project: project.name || "Unnamed project", mechanism: MECHANISM_DEFS[i]?.name ?? "Mechanism", functionalityStatus });
      });
    }
    const scalingRecords = Array.isArray(a12.scalingRecords) ? (a12.scalingRecords as ScalingRecordValue[]) : [];
    for (const r of scalingRecords) {
      if (!r.potential) continue;
      data.scaling.push({ ...ref, project: str(r.project), potential: r.potential, geographies: str(r.geographies), audienceSize: str(r.audienceSize) });
    }
    const convergenceRecords = Array.isArray(a12.convergenceRecords) ? (a12.convergenceRecords as ConvergenceRecordValue[]) : [];
    for (const r of convergenceRecords) {
      if (!r.goals && !r.government) continue;
      data.convergence.push({ ...ref, project: str(r.project), government: str(r.government), goals: str(r.goals) });
    }
    const riskProjects = Array.isArray(a12.riskProjects) ? (a12.riskProjects as RiskProjectValue[]) : [];
    for (const project of riskProjects) {
      (project.rows ?? []).forEach((row, i) => {
        if (!row.faced) return;
        data.risks.push({ ...ref, project: project.project || "Unnamed project", category: RISK_CATEGORY_LABELS[i] ?? "Other", faced: row.faced, mitigation: str(row.mitigation), status: (row.status as RiskRow["status"]) || "" });
      });
    }

    // Section 13 — Collaboration & Knowledge
    const a13 = record(answers.a13);
    if (str(a13.awareOfOtherGrantees) || str(a13.collaborationNotes)) {
      data.collaboration.push({ ...ref, awareOfOtherGrantees: str(a13.awareOfOtherGrantees), inContact: str(a13.inContact), notes: str(a13.collaborationNotes), keyLearning: str(a13.keyLearning) });
    }

    // Section 14 — SDG Alignment
    const a14 = record(answers.a14);
    for (const r of rows(a14.sdgRows)) {
      const sdgNumber = parseInt(str(r.sdgGoal), 10);
      if (!sdgNumber) continue;
      data.sdg.push({ ...ref, sdgNumber, relevantTarget: str(r.relevantTarget), contribution: str(r.contribution) });
    }
  }

  return data;
}

/** Distinct filter option lists, computed from the real org set in scope — never a
 *  hardcoded list that could drift out of sync with what's actually in the data. */
export function impactDashboardFilterOptions(data: ImpactDashboardData) {
  const states = [...new Set(data.orgs.flatMap((o) => o.states))].sort();
  const grantTypes = [...new Set(data.orgs.map((o) => o.grantType))].sort();
  const projectStatuses = [...new Set(data.orgs.map((o) => o.projectStatus))].sort();
  const programmes = [...new Set(data.projects.map((p) => p.name))].sort();
  return { states, grantTypes, projectStatuses, programmes };
}

export interface OrgComparisonMetrics {
  orgSlug: string;
  orgName: string;
  tier: GranteeTier;
  grantReceivedCr: number;
  expenditureCr: number;
  utilisationPct: number;
  outputAchievementPct: number;
  outcomeAchievementPct: number;
  statesCovered: number;
  projectCount: number;
  activeRisks: number;
  resolvedRisks: number;
  sustainabilityMechanisms: number;
  sdgCount: number;
}

/** "Comparison mode: select two or more organisations for side-by-side comparison" — one row
 *  of real, independently-computed metrics per organisation, covering every pairing the client
 *  listed (intra vs inter-org: grant utilisation, output achievement, outcome performance,
 *  geographic footprint, risks, sustainability, SDG alignment). */
export function compareOrganisations(data: ImpactDashboardData, orgSlugs: string[]): OrgComparisonMetrics[] {
  return orgSlugs
    .map((slug) => {
      const ref = data.orgs.find((o) => o.orgSlug === slug);
      if (!ref) return null;
      const received = ref.cumulativeGrantReceived;
      const spent = ref.cumulativeExpenditure;
      const outputs = data.outputs.filter((o) => o.orgSlug === slug);
      const outcomes = data.outcomes.filter((o) => o.orgSlug === slug);
      // /review finding (deep-dive pass) — this used to independently filter out target<=0
      // rows and cap each row at 100% before averaging, while lib/submission-transform.ts's
      // own pct()/average() (the source of org.achievement.outputPct/outcomePct everywhere
      // else this app shows achievement %) counts a target<=0 row as 0% and never caps. Same
      // org, same submitted data, two different numbers depending on whether you're looking
      // at the Comparison panel or anywhere else — matched to the established convention.
      const avgPct = (rows: { target: number; actual: number }[]) => {
        if (rows.length === 0) return 0;
        const pcts = rows.map((r) => (r.target > 0 ? Math.round((r.actual / r.target) * 100) : 0));
        return Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
      };
      const projects = data.projects.filter((p) => p.orgSlug === slug);
      const risks = data.risks.filter((r) => r.orgSlug === slug);
      return {
        orgSlug: slug,
        orgName: ref.orgName,
        tier: ref.tier,
        grantReceivedCr: received / 1_00_00_000,
        expenditureCr: spent / 1_00_00_000,
        utilisationPct: received > 0 ? Math.round((spent / received) * 100) : 0,
        outputAchievementPct: avgPct(outputs),
        outcomeAchievementPct: avgPct(outcomes),
        statesCovered: new Set(projects.map((p) => p.state).filter(Boolean)).size || ref.states.length,
        projectCount: projects.length,
        activeRisks: risks.filter((r) => r.status === "Active" || r.status === "Emerging").length,
        resolvedRisks: risks.filter((r) => r.status === "Resolved").length,
        sustainabilityMechanisms: data.sustainability.filter((s) => s.orgSlug === slug).length,
        sdgCount: new Set(data.sdg.filter((s) => s.orgSlug === slug).map((s) => s.sdgNumber)).size,
      };
    })
    .filter((m): m is OrgComparisonMetrics => m !== null);
}

export interface ImpactDashboardFilters {
  orgSlugs?: string[]; // explicit org restriction (org-scoped page: one slug; portfolio multi-select)
  state?: string;
  programme?: string;
  grantType?: string;
  projectStatus?: string;
}

/**
 * Applies "Global filters: Financial year, organisation, programme, geography, grant type and
 * project status" to an already-fetched dataset. Org-level filters (orgSlugs/grantType/
 * projectStatus/state-as-org-registered) narrow WHICH organisations are in scope, then every
 * row array is filtered down to just those organisations; `state`/`programme` additionally
 * narrow `projects` (and anything with its own project/programme field) to the exact matching
 * rows, not just "this org operates somewhere in that state." One function, reused by both the
 * org-scoped and portfolio-wide pages — filtering logic can't drift between them.
 */
export function filterImpactDashboardData(data: ImpactDashboardData, filters: ImpactDashboardFilters): ImpactDashboardData {
  const matchingOrgSlugs = new Set(
    data.orgs
      .filter((o) => !filters.orgSlugs || filters.orgSlugs.includes(o.orgSlug))
      .filter((o) => !filters.grantType || o.grantType === filters.grantType)
      .filter((o) => !filters.projectStatus || o.projectStatus === filters.projectStatus)
      .filter((o) => !filters.state || o.states.includes(filters.state))
      .map((o) => o.orgSlug)
  );

  function byOrg<T extends OrgRef>(rows: T[]): T[] {
    return rows.filter((r) => matchingOrgSlugs.has(r.orgSlug));
  }

  const projects = byOrg(data.projects).filter((p) => (!filters.state || p.state === filters.state) && (!filters.programme || p.name === filters.programme));
  const byProgramme = <T extends OrgRef & { programme?: string; project?: string }>(rows: T[]): T[] =>
    byOrg(rows).filter((r) => !filters.programme || r.programme === filters.programme || r.project === filters.programme);

  return {
    orgs: data.orgs.filter((o) => matchingOrgSlugs.has(o.orgSlug)),
    financial: byOrg(data.financial),
    otherFunders: byOrg(data.otherFunders),
    projects,
    outputs: byProgramme(data.outputs),
    outcomes: byProgramme(data.outcomes),
    impact: byProgramme(data.impact),
    feedback: byProgramme(data.feedback),
    fundingRelevance: byOrg(data.fundingRelevance),
    challenges: byProgramme(data.challenges),
    deviations: byProgramme(data.deviations),
    theoryOfChange: byOrg(data.theoryOfChange),
    sustainability: byProgramme(data.sustainability),
    scaling: byProgramme(data.scaling),
    convergence: byProgramme(data.convergence),
    risks: byProgramme(data.risks),
    collaboration: byOrg(data.collaboration),
    sdg: byOrg(data.sdg),
    documents: byOrg(data.documents),
    links: byOrg(data.links),
  };
}
