
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { config } from '../config';
import { getIncident, getParticipants, type Incident, type Participant } from '../api/incidents';
import { ParticipantList } from '../components/ParticipantList';
import { DroneDashboard } from '../components/DroneDashboard';
import { getAnnotations, createAnnotation, type Annotation, type AnnotationPriority, } from '../api/annotations';


type E2ESocketControl = {
  disconnect: () => void;
  reconnect: () => void;
};

declare global {
  interface Window {
    __incidentE2ESocket?: E2ESocketControl;
  }
}

export function IncidentRoomPage() {
  const { id } = useParams<{ id: string }>();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);

  const [annotations, setAnnotations] = useState<Annotation[]>([]);
const [placingMarker, setPlacingMarker] = useState(false);
const [selectedLocation, setSelectedLocation] = useState<{
  latitude: number;
  longitude: number;
} | null>(null);

const [markerTitle, setMarkerTitle] = useState('');
const [markerDescription, setMarkerDescription] = useState('');
const [markerPriority, setMarkerPriority] =
  useState<AnnotationPriority>('medium');
const [markerAuthor, setMarkerAuthor] = useState('');
const [savingMarker, setSavingMarker] = useState(false);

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

    setAnnotations([]);

    getAnnotations(id)
  .then((items) => {
    if (active) {
      setAnnotations((current) => {
        const merged = new Map(
          items.map((item) => [item.id, item])
        );

        for (const item of current) {
          merged.set(item.id, item);
        }

        return [...merged.values()];
      });
    }
  })
  .catch((err) => {
    if (active) setError(String(err));
  });

    const socket = io(config.apiUrl, {
      auth: { 'org-id': config.orgId },
    });

  
  
const enableE2EControls =
  import.meta.env.VITE_ENABLE_E2E_CONTROLS === 'true' &&
  new URLSearchParams(window.location.search)
    .get('e2eSocketControl') === '1';

if (enableE2EControls) {
  window.__incidentE2ESocket = {
    disconnect: () => socket.disconnect(),
    reconnect: () => socket.connect(),
  };
}

console.log('[F3 DEBUG]', {
  enabled: enableE2EControls,
  url: window.location.href,
  flag: import.meta.env.VITE_ENABLE_E2E_CONTROLS,
  controllerExists: !!window.__incidentE2ESocket,
});

    let connectionCount = 0;
    const faultSkipReconnectRecovery =
    import.meta.env.VITE_FAULT_SKIP_RECONNECT_RECOVERY === 'true';


socket.on('connect', () => {
  connectionCount += 1;

  setConnected(true);
  socket.emit('incident:subscribe', id);

  const isReconnect = connectionCount > 1;

  // F3: Deliberately skip fetching missed annotations
  // after a socket reconnection.
  if (isReconnect && faultSkipReconnectRecovery) {
    console.warn(
      '[FAULT F3] Skipping annotation recovery after reconnect'
    );
    return;
  }

  void getAnnotations(id)
    .then((items) => {
      if (!active) return;

      setAnnotations((current) => {
        const merged = new Map(
          items.map((item) => [item.id, item])
        );

        for (const item of current) {
          merged.set(item.id, item);
        }

        return [...merged.values()];
      });
    })
    .catch((err) => {
      if (active) setError(String(err));
    });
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

    socket.on('incident:annotation:created', (data: { 
      incidentId: string; annotation: Annotation }) => {
        if (!active || data.incidentId !== id) return;

    setAnnotations((current) => {
      if (current.some((item) => item.id === data.annotation.id)) {
        return current;
      }

      return [...current, data.annotation];
    });
  }
);

    socket.on('incident:error', (data: { message: string }) => {
      if (active) setError(data.message);
    });

    return () => {
      active = false;

      if (enableE2EControls) {
        delete window.__incidentE2ESocket;}
        
      socket.emit('incident:unsubscribe', id);
      socket.disconnect();
    };
  }, [id]);

  async function saveMarker() {
  if (!id || !selectedLocation || !markerTitle.trim()) return;

  setSavingMarker(true);

  try {
    const annotation = await createAnnotation(id, {
      title: markerTitle.trim(),
      description: markerDescription,
      priority: markerPriority,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      createdBy: markerAuthor.trim() || 'Incident Responder',
    });

    setAnnotations((current) =>
      current.some((item) => item.id === annotation.id)
        ? current
        : [...current, annotation]
    );

    setSelectedLocation(null);
    setPlacingMarker(false);
    setMarkerTitle('');
    setMarkerDescription('');
    setError('');
  } catch (err) {
    setError(String(err));
  } finally {
    setSavingMarker(false);
  }
}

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

        <div className="annotation-toolbar">
  <button
    type="button"
    disabled={incident.status !== 'active'}
    onClick={() => {
      setSelectedLocation(null);
      setPlacingMarker((current) => !current);
    }}
  >
    {placingMarker ? 'Cancel Placement' : '+ Add Marker'}
  </button>

  {placingMarker && (
    <p role="status">Click a location on the map to place a marker.</p>
  )}
</div>

{selectedLocation && (
  <form
    className="annotation-form"
    onSubmit={(event) => {
      event.preventDefault();
      void saveMarker();
    }}
  >
    <h3>New Map Annotation</h3>

    <p>
      Latitude: {selectedLocation.latitude.toFixed(5)}
      {' | '}
      Longitude: {selectedLocation.longitude.toFixed(5)}
    </p>

    <input
      aria-label="Marker title"
      placeholder="Marker title"
      value={markerTitle}
      onChange={(event) => setMarkerTitle(event.target.value)}
      required
    />

    <textarea
      aria-label="Marker description"
      placeholder="Description"
      value={markerDescription}
      onChange={(event) => setMarkerDescription(event.target.value)}
    />

    <select
      aria-label="Marker priority"
      value={markerPriority}
      onChange={(event) =>
        setMarkerPriority(event.target.value as AnnotationPriority)
      }
    >
      <option value="low">Low</option>
      <option value="medium">Medium</option>
      <option value="high">High</option>
    </select>

    <input
      aria-label="Marker author"
      placeholder="Your name"
      value={markerAuthor}
      onChange={(event) => setMarkerAuthor(event.target.value)}
      required
    />

    <button type="submit" disabled={savingMarker}>
      {savingMarker ? 'Saving...' : 'Save Marker'}
    </button>

    <button
      type="button"
      onClick={() => setSelectedLocation(null)}
    >
      Cancel
    </button>
  </form>
)}

        <DroneDashboard
  annotations={annotations}
  placingMarker={placingMarker}
  onMapClick={(latitude, longitude) => {
    setSelectedLocation({ latitude, longitude });
    setPlacingMarker(false);
  }}
/>

    <section className="incident-annotations">
  <h3>Shared Annotations ({annotations.length})</h3>

  {annotations.length === 0 && (
    <p>No annotations added yet.</p>
  )}

  {annotations.map((annotation) => (
    <article
      key={annotation.id}
      data-testid={`annotation-${annotation.id}`}
      className="annotation-item"
    >
      <strong>{annotation.title}</strong>
      <p>{annotation.description}</p>
      <small>
        {annotation.priority.toUpperCase()} priority
        {' · '}
        {annotation.createdBy}
      </small>
    </article>
  ))}
</section>

    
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
