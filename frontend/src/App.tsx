
import { BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';

import { CockpitPage } from './pages/CockpitPage';
import { CreateIncidentPage } from './pages/CreateIncidentPage';
import { JoinIncidentPage } from './pages/JoinIncidentPage';
import { IncidentRoomPage } from './pages/IncidentRoomPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CockpitPage />} />
        <Route
          path="/incidents/new"
          element={<CreateIncidentPage />}
        />
        <Route
          path="/incidents/:id/join"
          element={<JoinIncidentPage />}
        />
        <Route
          path="/incidents/:id"
          element={<IncidentRoomPage />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
