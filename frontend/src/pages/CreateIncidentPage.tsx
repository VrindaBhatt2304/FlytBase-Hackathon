
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIncident } from '../api/incidents';

export function CreateIncidentPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('fire');
  const [createdBy, setCreatedBy] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await createIncident({
        title,
        description,
        type,
        createdBy,
      });

      navigate(`/incidents/${response.incident.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create incident'
      );
    } finally {
      setLoading(false);
    }
  }

 
   return (
  <div className="incident-page">
    <div className="incident-card">
      <div className="incident-heading">
        <h1>Create New Incident</h1>
        <p>
          Start a collaborative incident response session.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="incident-form">
        <div className="incident-field">
          <label htmlFor="incident-title">Incident Title</label>
          <input
            id="incident-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Warehouse Fire"
            required
          />
        </div>

        <div className="incident-field">
          <label htmlFor="incident-description">Description</label>
          <textarea
            id="incident-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident..."
            rows={4}
          />
        </div>

        <div className="incident-field">
          <label htmlFor="incident-type">Incident Type</label>
          <select
            id="incident-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="fire">Fire</option>
            <option value="flood">Flood</option>
            <option value="accident">Accident</option>
            <option value="rescue">Search and Rescue</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="incident-field">
          <label htmlFor="operator-name">Operator Name</label>
          <input
            id="operator-name"
            value={createdBy}
            onChange={(e) => setCreatedBy(e.target.value)}
            placeholder="Enter your name"
            required
          />
        </div>

        {error && <p role="alert" className="incident-error">{error}</p>}

        <button
          type="submit"
          className="incident-submit"
          disabled={loading}
        >
          {loading ? 'Creating Incident...' : 'Create Incident'}
        </button>
      </form>
    </div>
  </div>
    );

}
