
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { config } from '../config';
import { getIncident, getParticipants, type Incident, type Participant } from '../api/incidents';
import { ParticipantList } from '../components/ParticipantList';
import { DroneDashboard } from '../components/DroneDashboard';

export function IncidentRoomPage() {
  const { id } = useParams<{ id: string }>();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!id) return;

    let active = true;

    getIncident(id)
      .then(({ incident }) => {
        if (active) setIncident(incident);
      })
      .catch((err) => {
        if (active) setError(String(err));
      });

    getParticipants(id)
      .then(({ participants }) => {
        if (active) setParticipants(participants);
      })
      .catch((err) => {
        if (active) setError(String(err));
      });

    const socket = io(config.apiUrl, {
      auth: { 'org-id': config.orgId },
    });

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('incident:subscribe', id);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('incident:participants', (data: {
      incidentId: string;
      participants: Participant[];
    }) => {
      if (active && data.incidentId === id) {
        setParticipants(data.participants);
      }
    });

    socket.on('incident:error', (data: { message: string }) => {
      if (active) setError(data.message);
    });

    return () => {
      active = false;
      socket.emit('incident:unsubscribe', id);
      socket.disconnect();
    };
  }, [id]);

  if (!id) return <p>Invalid incident link.</p>;
  if (error && !incident) {
  return (
    <div className="incident-room-page">
      <h2>Unable to open incident</h2>
      <p role="alert">{error}</p>
      <Link to="/incidents/new">Create a new incident</Link>
    </div>
  );
}

if (!incident) {
  return (
    <div className="incident-room-page">
      <p>Loading incident...</p>
    </div>
  );
}

   

return (
  <div className="incident-room-page">
    <header className="incident-room-header">
      <Link to="/">← Back to Cockpit</Link>

      <h1>{incident?.title ?? 'Loading incident...'}</h1>
      <p>{incident?.description}</p>

      <p>
        Status: {incident?.status ?? 'Loading'}
        {' | '}
        Live connection: {connected ? 'Connected' : 'Disconnected'}
      </p>
    </header>

    {error && (
      <p role="alert" className="incident-error">
        {error}
      </p>
    )}

    <div className="incident-room-content">
      <section className="incident-operations">
        <h2>Live Drone Operations</h2>
        <p>
          Monitor drone positions, telemetry and live video
          during this incident.
        </p>

        <DroneDashboard />
      </section>

      <aside className="incident-participants-panel">
        <h2>Incident Team</h2>

        <Link
          to={`/incidents/${id}/join`}
          className="incident-join-link"
        >
          + Join this incident
        </Link>

        <ParticipantList participants={participants} />
      </aside>
    </div>
  </div>
);


}
