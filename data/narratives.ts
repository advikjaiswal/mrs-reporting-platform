export interface UnintendedOutcome {
  outcome: string;
  sign: "Positive" | "Negative";
  response: string;
}

export interface TheoryOfChangeProfile {
  organisationId: string;
  applicable: boolean;
  unintendedOutcomes: UnintendedOutcome[];
  doDifferently?: string;
  keyLearning?: string;
}

export interface AdditionalityProfile {
  organisationId: string;
  whatWouldNotHappen: string;
  whyFundingCritical: string;
  similarActivitiesFunded: "Yes" | "No";
  howDiffered?: string;
}

export const theoryOfChangeProfiles: TheoryOfChangeProfile[] = [
  {
    organisationId: "org-1",
    applicable: true,
    unintendedOutcomes: [
      {
        outcome: "Neighbouring villages outside the original project boundary requested inclusion in the patrol network",
        sign: "Positive",
        response: "Extended lightweight patrol training to two additional villages using existing trainers, without additional grant draw-down.",
      },
      {
        outcome: "Early awareness sessions briefly increased reported sighting anxiety before conflict-mitigation measures were in place",
        sign: "Negative",
        response: "Resequenced the rollout so rapid-response infrastructure is in place before awareness sessions begin in a new village.",
      },
    ],
    doDifferently:
      "Stage conflict-mitigation infrastructure ahead of awareness campaigns rather than in parallel, and build a standing relationship with the district forest division before, not during, corridor mapping work.",
    keyLearning:
      "The assumption that awareness alone would reduce retaliatory incidents proved only partly true — behaviour change needed the rapid-response mechanism to be visibly in place first, not just the information.",
  },
  {
    organisationId: "org-2",
    applicable: true,
    unintendedOutcomes: [],
    doDifferently: "Begin community ranger recruitment earlier in the season, ahead of the monsoon access window closing.",
    keyLearning: "Corridor-level protection depends more on consistent ranger presence than on the number of camera-trap stations installed.",
  },
  { organisationId: "org-3", applicable: true, unintendedOutcomes: [], keyLearning: "Co-management framing worked better with fishing communities than a purely conservation-first framing." },
  { organisationId: "org-4", applicable: false, unintendedOutcomes: [] },
  { organisationId: "org-5", applicable: false, unintendedOutcomes: [] },
  { organisationId: "org-6", applicable: true, unintendedOutcomes: [], keyLearning: "Para-teacher recruitment from within the village meaningfully improved bridge-class attendance versus outside hires." },
  { organisationId: "org-7", applicable: false, unintendedOutcomes: [] },
  { organisationId: "org-8", applicable: false, unintendedOutcomes: [] },
];

export const additionalityProfiles: AdditionalityProfile[] = [
  {
    organisationId: "org-1",
    whatWouldNotHappen:
      "The dedicated rapid-response conflict-mitigation team would not exist — without it, retaliatory incidents would likely have continued at the prior rate, and the community patrol network would not have reached its current two-district scale this year.",
    whyFundingCritical:
      "Rainmatter funding covered the upfront cost of camera-trap infrastructure and patrol-team stipends before any cost-recovery revenue existed, which no other funder was willing to underwrite at this stage.",
    similarActivitiesFunded: "Yes",
    howDiffered:
      "The state forest department runs its own anti-poaching patrols in the same districts; this project's work is complementary — it focuses specifically on human-wildlife conflict response, a gap the department's patrols do not cover.",
  },
  {
    organisationId: "org-2",
    whatWouldNotHappen: "Corridor-level camera-trap monitoring would not have expanded beyond the single original site.",
    whyFundingCritical: "The grant funded equipment and ranger stipends that had no other committed source this year.",
    similarActivitiesFunded: "No",
  },
  {
    organisationId: "org-3",
    whatWouldNotHappen: "The fisher co-management groups would not have been formally constituted this year.",
    whyFundingCritical: "Funding covered facilitation costs for the multi-month community consultation process.",
    similarActivitiesFunded: "No",
  },
  {
    organisationId: "org-4",
    whatWouldNotHappen: "Women's livelihood collectives would have remained informal, without the training that let them register and access institutional credit.",
    whyFundingCritical: "Covered the legal registration and initial training costs no other funder had committed to.",
    similarActivitiesFunded: "Yes",
    howDiffered: "A state rural livelihoods mission operates a parallel scheme in one district; this project's collectives were formed independently and later referenced by the mission in its own training material.",
  },
  {
    organisationId: "org-5",
    whatWouldNotHappen: "Drought-resilient variety trials would have stayed limited to the original two demonstration plots.",
    whyFundingCritical: "Funded the seed stock and irrigation support for expansion to new farmer households.",
    similarActivitiesFunded: "No",
  },
  {
    organisationId: "org-6",
    whatWouldNotHappen: "The bridge-class programme would not have reached its current enrolment, and para-teacher stipends would have gone unfunded.",
    whyFundingCritical: "Covered recurring stipend costs through the full academic year.",
    similarActivitiesFunded: "No",
  },
  {
    organisationId: "org-7",
    whatWouldNotHappen: "Digital learning kits would not have been procured this cycle.",
    whyFundingCritical: "Covered the upfront hardware cost against a multi-year usage plan.",
    similarActivitiesFunded: "No",
  },
  {
    organisationId: "org-8",
    whatWouldNotHappen: "The river-basin monitoring stations would not have been installed, and the policy brief series would not have been published.",
    whyFundingCritical: "Covered monitoring equipment and research staff time with no other committed funder this cycle.",
    similarActivitiesFunded: "Yes",
    howDiffered: "A central government hydrology programme monitors flow at a coarser basin-wide resolution; this project's stations provide finer-grained, community-accessible data the government programme does not publish locally.",
  },
];

export function getToCProfile(organisationId: string): TheoryOfChangeProfile | undefined {
  return theoryOfChangeProfiles.find((t) => t.organisationId === organisationId);
}

export function getAdditionalityProfile(organisationId: string): AdditionalityProfile | undefined {
  return additionalityProfiles.find((a) => a.organisationId === organisationId);
}
