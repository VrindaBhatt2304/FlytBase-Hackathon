
export type IncidentStatus = 'active' | 'ended';

export interface Incident {
  id: string;
  title: string;
  description: string;
  type: string;
  status: IncidentStatus;
  createdBy: string;
  createdAt: string;
  endedAt?: string;
}

export interface Participant {
  id: string;
  incidentId: string;
  name: string;
  role: string;
  joinedAt: string;
  leftAt?: string;
}

export interface IncidentEvent {
  id: string;
  incidentId: string;
  type: string;
  actorId: string;
  timestamp: string;
  data: Record<string, unknown>;
}
