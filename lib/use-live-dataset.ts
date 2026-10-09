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
import type { Dataset } from "./dataset-types";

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

  useEffect(() => {
    setState(buildLiveDataset());
    setReady(true);
  }, []);

  return { dataset: state.dataset, liveOrgIds: state.liveOrgIds, ready };
}
