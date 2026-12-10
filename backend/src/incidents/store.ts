
import { randomUUID } from 'node:crypto';
import type { Incident, Participant } from './types.js';

export class IncidentStore {
  private incidents = new Map<string, Incident>();
  private participants = new Map<string, Participant[]>();

  createIncident(data: {
    title: string;
    description: string;
    type: string;
    createdBy: string;
  }): Incident {
    const incident: Incident = {
      id: randomUUID(),
      ...data,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    this.incidents.set(incident.id, incident);
    this.participants.set(incident.id, []);

    return incident;
  }

  getIncident(id: string): Incident | undefined {
    return this.incidents.get(id);
  }

  listIncidents(): Incident[] {
    return [...this.incidents.values()];
  }

  joinIncident(
    incidentId: string,
    name: string,
    role: string
  ): Participant {
    const incident = this.getIncident(incidentId);

    if (!incident) {
      throw new Error('Incident not found');
    }

    if (incident.status !== 'active') {
      throw new Error('Incident has ended');
    }

    const participant: Participant = {
      id: randomUUID(),
      incidentId,
      name,
      role,
      joinedAt: new Date().toISOString(),
    };

    this.participants.get(incidentId)!.push(participant);

    return participant;
  }

  getParticipants(incidentId: string): Participant[] {
    return this.participants.get(incidentId) ?? [];
  }

  endIncident(id: string): Incident {
    const incident = this.getIncident(id);

    if (!incident) {
      throw new Error('Incident not found');
    }

    if (incident.status === 'ended') {
      return incident;
    }

    incident.status = 'ended';
    incident.endedAt = new Date().toISOString();

    return incident;
  }
}
