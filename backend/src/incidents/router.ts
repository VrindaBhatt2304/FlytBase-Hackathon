
import { Router } from 'express';
import type { Request, Response } from 'express';
import { IncidentStore } from './store.js';
import type { Server } from 'socket.io';
import { AnnotationStore } from './annotations/store.js';
import { annotationRouter } from './annotations/router.js';


export function incidentRouter(store: IncidentStore, io: Server) {
  const router = Router();
  const annotationStore = new AnnotationStore();
  
  router.use('/:id/annotations', annotationRouter(store, annotationStore, io));

  router.post('/', (req: Request, res: Response) => {
    const { title, description, type, createdBy } = req.body ?? {};

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof createdBy !== 'string' ||
      !createdBy.trim() ||
      (description !== undefined &&
        typeof description !== 'string') ||
      (type !== undefined && typeof type !== 'string')
    ) {
      res.status(400).json({ error: 'Invalid incident details' });
      return;
    }

    const incident = store.createIncident({
      title: title.trim(),
      description: description ?? '',
      type: type ?? 'other',
      createdBy: createdBy.trim(),
    });

    res.status(201).json({ incident });
  });

  router.get('/', (_req: Request, res: Response) => {
    res.json({ incidents: store.listIncidents() });
  });

  router.get('/:id', (req: Request, res: Response) => {
    const incident = store.getIncident(req.params.id);

    if (!incident) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    res.json({ incident });
  });

  router.post('/:id/join', (req: Request, res: Response) => {
    const { name, role } = req.body ?? {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof role !== 'string' ||
      !role.trim()
    ) {
      res.status(400).json({ error: 'Name and role required' });
      return;
    }

    try {
      const participant = store.joinIncident(
        req.params.id,
        name.trim(),
        role.trim()
      );

      io.to(`incident:${req.params.id}`).emit(
      'incident:participants',
      {
        incidentId: req.params.id,
        participants: store.getParticipants(req.params.id),
      });

      res.status(201).json({ participant });
    } catch (error) {
      const message = (error as Error).message;
      res.status(
        message === 'Incident not found' ? 404 : 409
      ).json({ error: message });
    }
  });

  router.get('/:id/participants', (req: Request, res: Response) => {
    if (!store.getIncident(req.params.id)) {
      res.status(404).json({ error: 'Incident not found' });
      return;
    }

    res.json({
      participants: store.getParticipants(req.params.id),
    });
  });

  router.post('/:id/end', (req: Request, res: Response) => {
    try {
      const incident = store.endIncident(req.params.id);
      res.json({ incident });
    } catch {
      res.status(404).json({ error: 'Incident not found' });
    }
  });

  return router;
}
