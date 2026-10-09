import type {
  Organisation,
  Programme,
  OutputIndicator,
  OutcomeIndicator,
  ImpactStatement,
  FinancialLine,
  SdgAlignment,
  SustainabilityMechanism,
  Risk,
  ProgrammeDocument,
} from "@/types";

/**
 * The full shape every dashboard reads from. `data/*.ts` exports the seed
 * instance of this; `lib/use-live-dataset.ts` produces an override instance
 * (seed + any locally-submitted form data merged in) for the pages that
 * should react to a submission.
 */
export interface Dataset {
  organisations: Organisation[];
  programmes: Programme[];
  outputIndicators: OutputIndicator[];
  outcomeIndicators: OutcomeIndicator[];
  impactStatements: ImpactStatement[];
  financialLines: FinancialLine[];
  sdgAlignments: SdgAlignment[];
  sustainabilityMechanisms: SustainabilityMechanism[];
  risks: Risk[];
  documents: ProgrammeDocument[];
}
