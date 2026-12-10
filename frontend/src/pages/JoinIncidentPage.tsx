
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { joinIncident } from '../api/incidents';

export function JoinIncidentPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [role, setRole] = useState('firefighter');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;

    setLoading(true);
    setError('');

    try {
      const { participant } = await joinIncident(id, name, role);

      sessionStorage.setItem(
        `incident-participant:${id}`,
        participant.id
      );

      navigate(`/incidents/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to join incident'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 500, margin: '40px auto', padding: 24 }}>
      <h1>Join Incident</h1>
      <p>Enter your details to join the response team.</p>

      <form onSubmit={handleJoin}>
        <label>
          Your Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <label>
          Your Role
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="firefighter">Firefighter</option>
            <option value="police">Police</option>
            <option value="medical">Medical Responder</option>
            <option value="observer">Observer</option>
          </select>
        </label>

        {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Joining...' : 'Join Incident'}
        </button>
      </form>
    </div>
  );
}
