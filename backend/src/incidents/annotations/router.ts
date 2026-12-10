
import { Router } from 'express';
import type { Server } from 'socket.io';
import type { IncidentStore } from '../store.js';
import type { Request } from 'express';
type IncidentParams = {
  id: string;
};
import { AnnotationStore } from './store.js';
import type {
  AnnotationPriority,
  CreateAnnotationInput,
} from './types.js';

export function annotationRouter(
  incidents: IncidentStore,
  annotations: AnnotationStore,
  io: Server
) {
  const router = Router({ mergeParams: true });

  router.get('/', (req: Request<IncidentParams>, res) => {
  const incidentId = req.params.id;

  if (!incidents.getIncident(incidentId)) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }

  res.json({
    annotations: annotations.list(incidentId),
  });
});

  router.post('/', (req: Request<IncidentParams>, res) => {
    const incidentId = req.params.id;
    const incident = incidents.getIncident(incidentId);

    if (!incident) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    if (incident.status !== 'active') {
      res.status(409).json({ error: 'Incident has ended' });
      return;
    }

    const {
      title,
      description,
      priority,
      latitude,
      longitude,
      createdBy,
    } = req.body ?? {};

    const validPriority =
      priority === 'low' ||
      priority === 'medium' ||
      priority === 'high';

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof description !== 'string' ||
      typeof createdBy !== 'string' ||
      !createdBy.trim() ||
      !validPriority ||
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      res.status(400).json({
        error: 'Invalid annotation details',
      });
      return;
    }

    const input: CreateAnnotationInput = {
      title: title.trim(),
      description,
      priority: priority as AnnotationPriority,
      latitude,
      longitude,
      createdBy: createdBy.trim(),
    };

    const annotation = annotations.create(incidentId, input);

   // Fault F1: Save the annotation but suppress its live broadcast.
   //const dropBroadcast =
   //process.env.FAULT_DROP_ANNOTATION_BROADCAST === 'true';
   // if (!dropBroadcast) {
   // io.to(`incident:${incidentId}`).emit('incident:annotation:created',{ incidentId, annotation });
   // } else {
   // console.warn(
   // `[FAULT F1] Annotation broadcast suppressed for incident ${incidentId}`);
   //}

   /*const dropBroadcast =
  process.env.FAULT_DROP_ANNOTATION_BROADCAST === 'true';

const crossIncidentLeak =
  process.env.FAULT_CROSS_INCIDENT_LEAK === 'true';

if (!dropBroadcast) {
  if (crossIncidentLeak) {
    // F2: Incorrectly broadcasts to every connected client.
    io.emit('incident:annotation:created', {
      incidentId,
      annotation,
    });
  } else {
    io.to(`incident:${incidentId}`).emit(
      'incident:annotation:created',
      { incidentId, annotation }
    );
  }
}*/

  const dropBroadcast =
  process.env.FAULT_DROP_ANNOTATION_BROADCAST === 'true';

const crossIncidentLeak =
  process.env.FAULT_CROSS_INCIDENT_LEAK === 'true';

if (!dropBroadcast) {
  io.to(`incident:${incidentId}`).emit(
    'incident:annotation:created',
    { incidentId, annotation }
  );
}

// F2: Deliberately send the annotation to the wrong incident.
// This simulates a backend incident-routing/data-isolation defect.
if (crossIncidentLeak) {
  const otherIncident = incidents
    .listIncidents()
    .find((item) => item.id !== incidentId);

  if (otherIncident) {
    io.to(`incident:${otherIncident.id}`).emit(
      'incident:annotation:created',
      {
        incidentId: otherIncident.id,
        annotation,
      }
    );

    console.warn(
      `[FAULT F2] Leaked annotation ${annotation.id} into incident ${otherIncident.id}`
    );
  }
}
   res.status(201).json({ annotation });
  });

  return router;
}
