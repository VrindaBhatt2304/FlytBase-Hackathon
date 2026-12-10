
import type { Server } from 'socket.io';
import type { IncidentStore } from './store.js';

export function attachIncidentEvents(
  io: Server,
  store: IncidentStore
) {
  io.on('connection', (socket) => {
    socket.on(
      'incident:subscribe',
      (incidentId: unknown) => {
        if (typeof incidentId !== 'string') return;

        const incident = store.getIncident(incidentId);

        if (!incident) {
          socket.emit('incident:error', {
            message: 'Incident not found',
          });
          return;
        }

        socket.join(`incident:${incidentId}`);

        socket.emit('incident:participants', {
          incidentId,
          participants: store.getParticipants(incidentId),
        });
      }
    );

    socket.on(
      'incident:unsubscribe',
      (incidentId: unknown) => {
        if (typeof incidentId !== 'string') return;
        socket.leave(`incident:${incidentId}`);
      }
    );
  });
}
