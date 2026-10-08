import type { ProjectStatus, ThematicArea } from "./common";

export interface Programme {
  id: string;
  organisationId: string;
  name: string;
  thematicArea: ThematicArea;
  location: { state: string; district: string }[];
  startYear: number;
  endYear?: number;
  status: ProjectStatus;
}
