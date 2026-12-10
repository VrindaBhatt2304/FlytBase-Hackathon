
import type { Participant } from '../api/incidents';

interface Props {
  participants: Participant[];
}

export function ParticipantList({ participants }: Props) {
  return (
    <section>
      <h2>Responders ({participants.length})</h2>

      {participants.length === 0 ? (
        <p>No responders have joined yet.</p>
      ) : (
        <ul>
          {participants.map((participant) => (
            <li key={participant.id}>
              <strong>{participant.name}</strong>
              {' — '}
              {participant.role}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
