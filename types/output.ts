export interface OutputIndicator {
  id: string;
  organisationId: string;
  programmeId: string;
  indicator: string;
  stakeholderType: string;
  beneficiaryCount: number;
  annualTarget: number;
  annualActual: number;
  remarks?: string;
}
