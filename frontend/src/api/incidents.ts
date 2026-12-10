
import { apiFetch } from './client';

export interface Incident {
  id: string;
  title: string;
  description: string;
  type: string;
  status: 'active' | 'ended';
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

export async function createIncident(data: {
  title: string;
  description: string;
  type: string;
  createdBy: string;
}) {
  return apiFetch<{ incident: Incident }>(
    '/api/incidents',
    {
      method: 'POST',
      body: data,
    }
  );
}

export async function getIncident(id: string) {
  return apiFetch<{ incident: Incident }>(
    `/api/incidents/${encodeURIComponent(id)}`
  );
}

export async function joinIncident(
  id: string,
  name: string,
  role: string
) {
  return apiFetch<{ participant: Participant }>(
    `/api/incidents/${encodeURIComponent(id)}/join`,
    {
      method: 'POST',
      body: { name, role },
    }
  );
}

export async function getParticipants(id: string) {
  return apiFetch<{ participants: Participant[] }>(
    `/api/incidents/${encodeURIComponent(id)}/participants`
  );
}
