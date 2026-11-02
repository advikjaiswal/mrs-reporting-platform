"use client";

import Link from "next/link";
import { Building2, IndianRupee, FolderKanban, Users, Target, Network } from "lucide-react";
import { BentoStat } from "./bento-stat";
import { DashboardSection } from "./dashboard-section";
import { TargetProgressList } from "./target-progress-list";
import { MatrixGrid } from "./matrix-grid";
import { NarrativeCard } from "./narrative-card";
import { IndiaMap } from "./india-map";
import { DonutChart } from "@/components/charts/donut-chart";
import { RankedBarChart } from "@/components/charts/ranked-bar-chart";
import { GroupedBarChart } from "@/components/charts/grouped-bar-chart";
import { StackedBarChart } from "@/components/charts/stacked-bar-chart";
import { formatCr, formatPercent } from "@/lib/format";
import { SERIES, STATUS, ICON_ACCENTS, SEQUENTIAL } from "@/lib/chart-colors";
import type { ImpactDashboardData } from "@/lib/data/impact-dashboard";

function count<T>(items: T[], key: (t: T) => string): { label: string; value: number }[] {
  const m = new Map<string, number>();
  for (const item of items) {
    const k = key(item) || "Not specified";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function statesOf(data: ImpactDashboardData): { state: string; count: number }[] {
  const m = new Map<string, number>();
  const source = data.projects.length > 0 ? data.projects.map((p) => p.state) : data.orgs.flatMap((o) => o.states);
  for (const s of source) {
    if (!s) continue;
    m.set(s, (m.get(s) ?? 0) + 1);
  }
  return [...m.entries()].map(([state, count]) => ({ state, count }));
}

/**
 * All 14 dashboard sections from the client's spec, rendered from one shared ImpactDashboardData
 * payload — the exact same component serves the org-scoped page (data pre-filtered to one org)
 * and the portfolio-wide page (data across every RBAC-scoped org). Every visualization is built
 * from real extracted rows (lib/data/impact-dashboard.ts); a section with zero matching rows
 * shows an honest empty state via DashboardSection, never a fabricated number.
 */
export function ImpactDashboardSections({ data, isPortfolio }: { data: ImpactDashboardData; isPortfolio: boolean }) {
  // Authoritative cumulative figures from Section 1, not a sum of Section 2's (often partially
  // or never filled) receipts/expenditure repeatable tables — see OrgRef's own comment.
  const totalGrantReceived = data.orgs.reduce((s, o) => s + o.cumulativeGrantReceived, 0);
  const totalExpenditure = data.orgs.reduce((s, o) => s + o.cumulativeExpenditure, 0);
  const grantTypeCounts = count(data.orgs, (o) => o.grantType);
  const projectStatusCounts = count(data.orgs, (o) => o.projectStatus);
  const geoStates = statesOf(data);

  return (
    <div className="space-y-5">
      {/* Section 1 — Grantee Details */}
      <DashboardSection
        title="Section 1 · Grantee Details"
        description="Number of organisations, grant size, project status, grant type"
        rows={data.orgs.map((o) => ({ organisation: o.orgName, grantType: o.grantType, projectStatus: o.projectStatus, states: o.states.join("; "), tier: o.tier }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "grantType", label: "Grant Type" },
          { key: "projectStatus", label: "Project Status" },
          { key: "states", label: "States" },
          { key: "tier", label: "Tier" },
        ]}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <BentoStat icon={Building2} label={isPortfolio ? "Organisations" : "Reporting As"} value={isPortfolio ? String(data.orgs.length) : data.orgs[0]?.orgName ?? "—"} accent={ICON_ACCENTS[0]} />
          <BentoStat icon={IndianRupee} label="Total Grant Size" value={formatCr(totalGrantReceived)} accent={ICON_ACCENTS[2]} />
          <BentoStat icon={FolderKanban} label="Project-Based Grants" value={String(grantTypeCounts.find((g) => g.label === "Project-Based")?.value ?? 0)} subStat={`of ${data.orgs.length} org(s)`} accent={ICON_ACCENTS[1]} />
          <BentoStat icon={Target} label="Ongoing Projects" value={String(projectStatusCounts.find((g) => g.label === "Ongoing")?.value ?? 0)} subStat={`of ${data.orgs.length} org(s)`} accent={ICON_ACCENTS[6]} />
        </div>
        {geoStates.length > 0 && (
          <div className="mt-4">
            <IndiaMap mode="national" data={geoStates} legendLabel="Organisations / projects per state" />
          </div>
        )}
      </DashboardSection>

      {/* Section 2 — Financial Statement */}
      <DashboardSection
        title="Section 2 · Financial Statement"
        description="Fund utilisation %, unspent funds, expenditure by category, other funders"
        rows={data.financial.map((f) => ({ organisation: f.orgName, kind: f.kind, category: f.category, budgeted: f.budgeted, actual: f.actual }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "kind", label: "Type" },
          { key: "category", label: "Category" },
          { key: "budgeted", label: "Budgeted (₹)" },
          { key: "actual", label: "Actual (₹)" },
        ]}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <BentoStat icon={IndianRupee} label="Grant Received" value={formatCr(totalGrantReceived)} accent={SERIES.planned} />
            <BentoStat icon={IndianRupee} label="Expenditure" value={formatCr(totalExpenditure)} accent={SERIES.actual} />
            <BentoStat
              icon={Target}
              label="Fund Utilisation %"
              value={formatPercent(totalGrantReceived > 0 ? Math.round((totalExpenditure / totalGrantReceived) * 100) : 0)}
              accent={STATUS.good}
            />
            <BentoStat icon={IndianRupee} label="Unspent (Closing Balance)" value={formatCr(Math.max(0, totalGrantReceived - totalExpenditure))} accent={STATUS.warning} />
          </div>
          {data.financial.filter((f) => f.kind === "expenditure").length > 0 && (
            <DonutChart
              centerValue={formatCr(totalExpenditure, 1)}
              centerLabel="Total Expenditure"
              data={count(
                data.financial.filter((f) => f.kind === "expenditure"),
                (f) => f.category
              ).map((d, i) => ({ ...d, color: SEQUENTIAL[i % SEQUENTIAL.length] }))}
            />
          )}
        </div>
        {data.otherFunders.length > 0 && (
          <div className="mt-4">
            <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Other Funders This Year</h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.otherFunders.map((f, i) => (
                <div key={i} className="rounded-md border border-border px-3 py-2 text-xs">
                  <p className="font-medium text-foreground">{f.funderName}</p>
                  <p className="text-muted-foreground">
                    {formatCr(f.amount)} · {f.purpose} ·{" "}
                    <Link href={`/app/organisations/${f.orgSlug}`} className="text-primary hover:underline">
                      {f.orgName}
                    </Link>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </DashboardSection>

      {/* Section 3 — Programme Details */}
      <DashboardSection
        title="Section 3 · Programme / Project Details"
        description="Projects by geography, status, duration"
        rows={data.projects.map((p) => ({ organisation: p.orgName, project: p.name, state: p.state, district: p.district, status: p.status, start: p.startDate, end: p.endDate }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "project", label: "Project" },
          { key: "state", label: "State" },
          { key: "district", label: "District" },
          { key: "status", label: "Status" },
          { key: "start", label: "Start" },
          { key: "end", label: "End" },
        ]}
      >
        {data.projects.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No programme/project records reported yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Project Geography & Status</h4>
              <IndiaMap mode="national" data={geoStates} legendLabel="Projects per state" />
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Projects by Status</h4>
              <RankedBarChart data={count(data.projects, (p) => p.status)} />
            </div>
          </div>
        )}
        {data.projects.length > 0 && (
          <div className="mt-4">
            <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Project Timeline</h4>
            <ProjectTimeline projects={data.projects} />
          </div>
        )}
      </DashboardSection>

      {/* Section 4 — Output Summary */}
      <DashboardSection
        title="Section 4 · Output Summary"
        description="Output achievement %, beneficiaries, stakeholder types"
        rows={data.outputs.map((o) => ({ organisation: o.orgName, programme: o.programme, indicator: o.indicator, stakeholderType: o.stakeholderType, target: o.target, actual: o.actual }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "programme", label: "Programme" },
          { key: "indicator", label: "Indicator" },
          { key: "stakeholderType", label: "Stakeholder Type" },
          { key: "target", label: "Target" },
          { key: "actual", label: "Actual" },
        ]}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TargetProgressList
            data={data.outputs.slice(0, 10).map((o) => ({ label: `${o.indicator}${isPortfolio ? ` — ${o.orgName}` : ""}`, sublabel: o.programme, target: o.target, actual: o.actual }))}
          />
          {data.outputs.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Beneficiaries by Stakeholder Type</h4>
              <RankedBarChart
                data={Object.entries(
                  data.outputs.reduce<Record<string, number>>((acc, o) => {
                    const k = o.stakeholderType || "Not specified";
                    acc[k] = (acc[k] ?? 0) + o.stakeholderCount;
                    return acc;
                  }, {})
                )
                  .map(([label, value]) => ({ label, value }))
                  .sort((a, b) => b.value - a.value)}
              />
            </div>
          )}
        </div>
      </DashboardSection>

      {/* Section 5 — Outcomes Summary */}
      <DashboardSection
        title="Section 5 · Outcomes Summary"
        description="Outcome achievement %, baseline vs actual, beneficiary reach"
        rows={data.outcomes.map((o) => ({ organisation: o.orgName, programme: o.programme, indicator: o.indicator, baseline: o.baseline, observed: o.observed, target: o.target, actual: o.actual }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "programme", label: "Programme" },
          { key: "indicator", label: "Indicator" },
          { key: "baseline", label: "Baseline" },
          { key: "observed", label: "Observed" },
          { key: "target", label: "Target" },
          { key: "actual", label: "Actual" },
        ]}
      >
        <TargetProgressList
          data={data.outcomes.slice(0, 10).map((o) => ({ label: `${o.indicator}${isPortfolio ? ` — ${o.orgName}` : ""}`, sublabel: o.baseline ? `Baseline: ${o.baseline}` : o.programme, target: o.target, actual: o.actual }))}
        />
      </DashboardSection>

      {/* Section 6 — Impact Summary */}
      <DashboardSection
        title="Section 6 · Impact Summary"
        description="Community, district, state and policy-level impacts"
        rows={data.impact.map((i) => ({ organisation: i.orgName, level: i.level, kind: i.kind, programme: i.programme, statement: i.statement }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "level", label: "Level" },
          { key: "kind", label: "Observed / Anticipated" },
          { key: "programme", label: "Programme" },
          { key: "statement", label: "Statement" },
        ]}
      >
        {data.impact.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No impact statements reported yet.</p>
        ) : (
          <StackedBarChart
            data={(["Community", "District", "State/National", "Policy"] as const).map((level) => ({
              level,
              Observed: data.impact.filter((i) => i.level === level && i.kind === "Observed").length,
              Anticipated: data.impact.filter((i) => i.level === level && i.kind === "Anticipated").length,
            }))}
            categoryKey="level"
            series={[
              { key: "Observed", label: "Observed", color: SERIES.actual },
              { key: "Anticipated", label: "Anticipated", color: SERIES.planned },
            ]}
          />
        )}
      </DashboardSection>

      {/* Section 7 — Stakeholder Feedback */}
      <DashboardSection
        title="Section 7 · Stakeholder & Community Feedback"
        description="Feedback sources, concerns, recurring themes"
        rows={data.feedback.map((f) => ({ organisation: f.orgName, project: f.project, source: f.source, feedback: f.keyFeedback, influenced: f.howInfluenced }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "project", label: "Project" },
          { key: "source", label: "Source" },
          { key: "feedback", label: "Key Feedback" },
          { key: "influenced", label: "How It Influenced Work" },
        ]}
      >
        {data.feedback.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No stakeholder feedback reported yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RankedBarChart data={count(data.feedback, (f) => f.source)} />
            <div className="grid grid-cols-1 gap-2">
              {data.feedback.slice(0, 4).map((f, i) => (
                <NarrativeCard key={i} quote={f.keyFeedback} orgName={f.orgName} orgSlug={f.orgSlug} meta={f.source} />
              ))}
            </div>
          </div>
        )}
      </DashboardSection>

      {/* Section 8 — Funding Relevance */}
      <DashboardSection
        title="Section 8 · Funding Relevance"
        description="Additionality, funding contribution, counterfactual findings"
        rows={data.fundingRelevance.map((f) => ({ organisation: f.orgName, claim: f.claim, whyCritical: f.whyCritical, counterfactual: f.counterfactualNote }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "claim", label: "What Would Not Have Happened" },
          { key: "whyCritical", label: "Why Funding Was Critical" },
          { key: "counterfactual", label: "Counterfactual Note" },
        ]}
      >
        {data.fundingRelevance.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No funding relevance narrative reported yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.fundingRelevance.map((f, i) => (
              <NarrativeCard key={i} quote={f.claim} orgName={f.orgName} orgSlug={f.orgSlug} meta={f.whyCritical ? "Why funding was critical ↴" : undefined} />
            ))}
          </div>
        )}
      </DashboardSection>

      {/* Section 9 — Challenges */}
      <DashboardSection
        title="Section 9 · Challenges & Adaptive Management"
        description="Minor, moderate and significant challenges"
        rows={data.challenges.map((c) => ({ organisation: c.orgName, project: c.project, challenge: c.challenge, impactLevel: c.impactLevel, kind: c.kind, action: c.action }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "project", label: "Project" },
          { key: "challenge", label: "Challenge" },
          { key: "impactLevel", label: "Impact Level" },
          { key: "kind", label: "Encountered / Foreseen" },
          { key: "action", label: "Action Taken" },
        ]}
      >
        <MatrixGrid
          rows={[...new Set(data.challenges.map((c) => (isPortfolio ? c.orgName : c.project || "General")))]}
          columns={[
            { key: "Minor", label: "Minor", color: STATUS.good },
            { key: "Moderate", label: "Moderate", color: STATUS.warning },
            { key: "Significant", label: "Significant", color: STATUS.critical },
          ]}
          cell={(row, col) => data.challenges.filter((c) => (isPortfolio ? c.orgName : c.project || "General") === row && c.impactLevel === col).length}
        />
      </DashboardSection>

      {/* Section 10 — Deviations */}
      <DashboardSection
        title="Section 10 · Deviations from Project Plan"
        description="Scope, geography, budget, timeline and personnel deviations"
        rows={data.deviations.map((d) => ({ organisation: d.orgName, project: d.project, type: d.deviationType, description: d.description, reason: d.reason, notified: d.rainmatterNotified }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "project", label: "Project" },
          { key: "type", label: "Deviation Type" },
          { key: "description", label: "Description" },
          { key: "reason", label: "Reason" },
          { key: "notified", label: "Rainmatter Notified?" },
        ]}
      >
        {data.deviations.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No deviations reported yet.</p>
        ) : (
          <StackedBarChart
            data={[...new Set(data.deviations.map((d) => d.deviationType))].map((type) => ({
              type,
              Notified: data.deviations.filter((d) => d.deviationType === type && d.rainmatterNotified === "Yes").length,
              "Not Notified": data.deviations.filter((d) => d.deviationType === type && d.rainmatterNotified !== "Yes").length,
            }))}
            categoryKey="type"
            series={[
              { key: "Notified", label: "Rainmatter Notified", color: STATUS.good },
              { key: "Not Notified", label: "Not Notified", color: STATUS.warning },
            ]}
          />
        )}
      </DashboardSection>

      {/* Section 11 — Theory of Change */}
      <DashboardSection
        title="Section 11 · Theory of Change Assessment"
        description="Validated, challenged and unintended outcomes"
        rows={data.theoryOfChange.map((t) => ({ organisation: t.orgName, assumptionsTrue: t.assumptionsTrue, assumptionsChallenged: t.assumptionsChallenged, unintendedCount: t.unintendedOutcomes.length }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "assumptionsTrue", label: "Assumptions Proving True" },
          { key: "assumptionsChallenged", label: "Assumptions Challenged" },
          { key: "unintendedCount", label: "Unintended Outcomes" },
        ]}
      >
        <MatrixGrid
          rows={data.theoryOfChange.map((t) => t.orgName)}
          columns={[
            { key: "validated", label: "Validated", color: STATUS.good },
            { key: "challenged", label: "Challenged", color: STATUS.warning },
            { key: "unintendedPos", label: "Unintended +", color: SERIES.planned },
            { key: "unintendedNeg", label: "Unintended −", color: STATUS.critical },
          ]}
          cell={(row, col) => {
            const t = data.theoryOfChange.find((t) => t.orgName === row);
            if (!t) return 0;
            if (col === "validated") return t.assumptionsTrue ? 1 : 0;
            if (col === "challenged") return t.assumptionsChallenged ? 1 : 0;
            if (col === "unintendedPos") return t.unintendedOutcomes.filter((u) => u.sign === "Positive").length;
            return t.unintendedOutcomes.filter((u) => u.sign === "Negative").length;
          }}
        />
      </DashboardSection>

      {/* Section 12 — Sustainability & Scaling */}
      <DashboardSection
        title="Section 12 · Sustainability & Scaling"
        description="Mechanisms established, scaling potential, risk status"
        rows={data.sustainability.map((s) => ({ organisation: s.orgName, project: s.project, functionalityStatus: s.functionalityStatus }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "project", label: "Project" },
          { key: "functionalityStatus", label: "Functionality Status" },
        ]}
      >
        {data.sustainability.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No sustainability mechanisms reported yet.</p>
        ) : (
          <MatrixGrid
            rows={[...new Set(data.sustainability.map((s) => (isPortfolio ? s.orgName : s.project)))]}
            columns={["Functional", "Partly functional", "Not functional", "Not assessed"].map((s) => ({
              key: s,
              label: s,
              color: s === "Functional" ? STATUS.good : s === "Partly functional" ? STATUS.warning : s === "Not functional" ? STATUS.critical : STATUS.muted,
            }))}
            cell={(row, col) => data.sustainability.filter((s) => (isPortfolio ? s.orgName : s.project) === row && s.functionalityStatus === col).length}
          />
        )}
        {data.scaling.length > 0 && (
          <div className="mt-4">
            <h4 className="mb-2 text-xs font-semibold text-muted-foreground">Scaling Potential</h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.scaling.map((s, i) => (
                <NarrativeCard key={i} quote={s.potential} orgName={s.orgName} orgSlug={s.orgSlug} meta={s.geographies || s.project} />
              ))}
            </div>
          </div>
        )}
      </DashboardSection>

      {/* Section 13 — Collaboration & Knowledge */}
      <DashboardSection
        title="Section 13 · Collaboration & Knowledge"
        description="Inter-grantee connections and collaborations"
        rows={data.collaboration.map((c) => ({ organisation: c.orgName, awareOfOtherGrantees: c.awareOfOtherGrantees, inContact: c.inContact, notes: c.notes }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "awareOfOtherGrantees", label: "Aware of Other Grantees" },
          { key: "inContact", label: "In Contact" },
          { key: "notes", label: "Notes" },
        ]}
      >
        {data.collaboration.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No collaboration data reported yet. (This section captures awareness/contact with other grantees, not named connections — there isn&apos;t enough structured data in the
            form to draw an accurate inter-grantee network graph without guessing at relationships that weren&apos;t actually reported.)
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-3">
              <BentoStat
                icon={Network}
                label="Aware of Other Grantees"
                value={`${data.collaboration.filter((c) => c.awareOfOtherGrantees === "Yes").length} / ${data.collaboration.length}`}
                accent={SERIES.planned}
              />
              <BentoStat
                icon={Users}
                label="Actively In Contact"
                value={`${data.collaboration.filter((c) => c.inContact === "Yes").length} / ${data.collaboration.length}`}
                accent={STATUS.good}
              />
            </div>
            <div className="grid grid-cols-1 gap-2">
              {data.collaboration
                .filter((c) => c.notes)
                .slice(0, 3)
                .map((c, i) => (
                  <NarrativeCard key={i} quote={c.notes} orgName={c.orgName} orgSlug={c.orgSlug} />
                ))}
            </div>
          </div>
        )}
      </DashboardSection>

      {/* Section 14 — SDG Alignment */}
      <DashboardSection
        title="Section 14 · SDG Alignment"
        description="Number of projects and interventions aligned with each SDG"
        rows={data.sdg.map((s) => ({ organisation: s.orgName, sdg: `SDG ${s.sdgNumber}`, target: s.relevantTarget, contribution: s.contribution }))}
        columns={[
          { key: "organisation", label: "Organisation" },
          { key: "sdg", label: "SDG" },
          { key: "target", label: "Relevant Target" },
          { key: "contribution", label: "Contribution" },
        ]}
      >
        {data.sdg.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No SDG alignment reported yet.</p>
        ) : (
          <RankedBarChart
            data={[...new Set(data.sdg.map((s) => s.sdgNumber))]
              .sort((a, b) => a - b)
              .map((n) => ({ label: `SDG ${n}`, value: data.sdg.filter((s) => s.sdgNumber === n).length }))}
          />
        )}
      </DashboardSection>
    </div>
  );
}

/** A simple real-date horizontal timeline — each project's bar spans its own start→end date,
 *  positioned on a shared axis. No library; proportional divs are enough for this. */
function ProjectTimeline({ projects }: { projects: ImpactDashboardData["projects"] }) {
  const parsed = projects
    .map((p) => ({ ...p, start: Date.parse(p.startDate), end: Date.parse(p.endDate) }))
    .filter((p) => !Number.isNaN(p.start) && !Number.isNaN(p.end) && p.end >= p.start);
  if (parsed.length === 0) return <p className="text-xs text-muted-foreground">No projects with both a start and end date yet.</p>;

  const min = Math.min(...parsed.map((p) => p.start));
  const max = Math.max(...parsed.map((p) => p.end));
  const span = Math.max(1, max - min);

  return (
    <div className="space-y-2">
      {parsed.slice(0, 12).map((p, i) => {
        const left = ((p.start - min) / span) * 100;
        const width = Math.max(1.5, ((p.end - p.start) / span) * 100);
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="w-32 shrink-0 truncate text-xs text-muted-foreground" title={p.name}>
              {p.name}
            </span>
            <div className="relative h-4 flex-1 rounded bg-muted">
              <div
                className="absolute top-0 h-4 rounded"
                style={{ left: `${left}%`, width: `${width}%`, backgroundColor: p.status === "Completed" ? SERIES.planned : STATUS.good }}
                title={`${p.startDate} → ${p.endDate}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
