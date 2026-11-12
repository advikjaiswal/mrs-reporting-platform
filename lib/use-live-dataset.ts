"use client";

import { useEffect, useState } from "react";
import { organisations as seedOrganisations } from "@/data/organisations";
import { programmes as seedProgrammes } from "@/data/programmes";
import { outputIndicators as seedOutputs } from "@/data/outputs";
import { outcomeIndicators as seedOutcomes } from "@/data/outcomes";
import { impactStatements as seedImpact } from "@/data/impact";
import { financialLines as seedFinancials } from "@/data/financials";
import { sdgAlignments as seedSdg } from "@/data/sdg";
import { sustainabilityMechanisms as seedSustainability } from "@/data/sustainability";
import { risks as seedRisks } from "@/data/risks";
import { documents as seedDocuments } from "@/data/documents";
import { readStoredSubmission } from "./submission-storage";
import { hasMeaningfulSubmission, buildSubmissionOverride } from "./submission-transform";
import { readCustomOrgs, initialsFor } from "./custom-orgs";
import type { Dataset } from "./dataset-types";
import type { Organisation } from "@/types";

function seedDataset(): Dataset {
  return {
    organisations: seedOrganisations,
    programmes: seedProgrammes,
    outputIndicators: seedOutputs,
    outcomeIndicators: seedOutcomes,
    impactStatements: seedImpact,
    financialLines: seedFinancials,
    sdgAlignments: seedSdg,
    sustainabilityMechanisms: seedSustainability,
    risks: seedRisks,
    documents: seedDocuments,
  };
}

function buildLiveDataset(): { dataset: Dataset; liveOrgIds: Set<string> } {
  const dataset = seedDataset();
  const liveOrgIds = new Set<string>();

  for (const org of seedOrganisations) {
    const stored = readStoredSubmission(org.slug);
    if (!stored || !hasMeaningfulSubmission(stored.answers)) continue;

    const override = buildSubmissionOverride(org, stored.answers);
    liveOrgIds.add(org.id);

    dataset.organisations = dataset.organisations.map((o) =>
      o.id === org.id ? { ...o, ...override.org, submissionStatus: stored.submitted ? "Submitted" : "In Progress" } : o
    );

    if (override.outputIndicators.length > 0) {
      dataset.outputIndicators = [...dataset.outputIndicators.filter((o) => o.organisationId !== org.id), ...override.outputIndicators];
    }
    if (override.outcomeIndicators.length > 0) {
      dataset.outcomeIndicators = [...dataset.outcomeIndicators.filter((o) => o.organisationId !== org.id), ...override.outcomeIndicators];
    }
    if (override.impactStatements.length > 0) {
      dataset.impactStatements = [...dataset.impactStatements.filter((i) => i.organisationId !== org.id), ...override.impactStatements];
    }
    if (override.financialLines.length > 0) {
      dataset.financialLines = [...dataset.financialLines.filter((f) => f.organisationId !== org.id), ...override.financialLines];
    }
    if (override.sdgAlignments.length > 0) {
      dataset.sdgAlignments = [...dataset.sdgAlignments.filter((s) => s.organisationId !== org.id), ...override.sdgAlignments];
    }
    if (override.sustainabilityMechanisms.length > 0) {
      dataset.sustainabilityMechanisms = [...dataset.sustainabilityMechanisms.filter((m) => m.organisationId !== org.id), ...override.sustainabilityMechanisms];
    }
    if (override.risks.length > 0) {
      dataset.risks = [...dataset.risks.filter((r) => r.organisationId !== org.id), ...override.risks];
    }
  }

  for (const custom of readCustomOrgs()) {
    const stored = readStoredSubmission(custom.slug);
    if (!stored || !hasMeaningfulSubmission(stored.answers)) continue;

    const baseOrg: Organisation = {
      id: custom.id,
      slug: custom.slug,
      name: custom.name,
      logoInitials: initialsFor(custom.name),
      thematicAreas: custom.thematicAreas.length > 0 ? custom.thematicAreas : ["Other"],
      states: custom.states,
      districts: [],
      orgType: "Partner Organisation",
      verified: false,
      orgStatus: "Ongoing",
      reportingYear: custom.reportingYear,
      submissionStatus: "Not Started",
      grant: { cumulativeReceived: 0, cumulativeExpenditure: 0 },
      beneficiaries: { direct: 0, indirect: 0 },
      achievement: { outputPct: 0, outcomePct: 0 },
      outputRollup: { totalTargets: 0, achieved: 0 },
      outcomeRollup: { totalIndicators: 0, achieved: 0 },
      impactStatements: { observed: 0, emerging: 0 },
      programmeIds: [],
    };

    const override = buildSubmissionOverride(baseOrg, stored.answers);
    const mergedOrg: Organisation = { ...baseOrg, ...override.org, submissionStatus: stored.submitted ? "Submitted" : "In Progress" };

    dataset.organisations = [...dataset.organisations, mergedOrg];
    liveOrgIds.add(mergedOrg.id);
    dataset.outputIndicators = [...dataset.outputIndicators, ...override.outputIndicators];
    dataset.outcomeIndicators = [...dataset.outcomeIndicators, ...override.outcomeIndicators];
    dataset.impactStatements = [...dataset.impactStatements, ...override.impactStatements];
    dataset.financialLines = [...dataset.financialLines, ...override.financialLines];
    dataset.sdgAlignments = [...dataset.sdgAlignments, ...override.sdgAlignments];
    dataset.sustainabilityMechanisms = [...dataset.sustainabilityMechanisms, ...override.sustainabilityMechanisms];
    dataset.risks = [...dataset.risks, ...override.risks];
  }

  return { dataset, liveOrgIds };
}

/**
 * Seed data merged with any locally-submitted Annual Report answers found in
 * localStorage. Computed once on mount (client-only — Server Components
 * never see localStorage), which matches the real demo flow: fill out the
 * form, submit, land on a dashboard page, see it reflect your answers.
 */
export function useLiveDataset(): { dataset: Dataset; liveOrgIds: Set<string>; ready: boolean } {
  const [state, setState] = useState<{ dataset: Dataset; liveOrgIds: Set<string> }>(() => ({ dataset: seedDataset(), liveOrgIds: new Set() }));
  const [ready, setReady] = useState(false);

  // Deliberately not a lazy useState initializer: buildLiveDataset() reads localStorage,
  // which doesn't exist during SSR — this can only run after mount. `ready` is part of this
  // hook's public contract across ~10 consumer pages (distinguishes "seed data, haven't
  // checked localStorage yet" from "checked, this is live"), so changing the mechanism here
  // (e.g. useSyncExternalStore) without live-testing every consumer risks a regression this
  // session can't verify without a browser. One-time, SSR-incompatible hydration read, not an
  // accidental cascading-render bug.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(buildLiveDataset());
    setReady(true);
  }, []);

  return { dataset: state.dataset, liveOrgIds: state.liveOrgIds, ready };
}
