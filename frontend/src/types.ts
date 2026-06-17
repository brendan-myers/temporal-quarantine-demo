export type Phase =
  | "ACTIVE"
  | "ISOLATING"
  | "QUARANTINED"
  | "RESTORING"
  | "RESTORED";

export type ResourceStatus = "ACTIVE" | "ISOLATING" | "ISOLATED" | "RESTORING";

export interface Resource {
  id: string;
  name: string;
  type: string;
  region: string;
  status: ResourceStatus;
}

export interface Group {
  project: string;
  team: string;
  id: string;
  name: string;
  resources: Resource[];
  phase: Phase;
  webUi: string;
}
