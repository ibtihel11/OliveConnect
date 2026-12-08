import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { RequireAuth, HomeRedirect } from '../auth/RequireAuth';
import { DashboardPage } from '../features/m4/DashboardPage';
import { ResourcesPage } from '../features/m3/ResourcesPage';
import { OperationsPage } from '../features/m3/OperationsPage';
import { MapPage } from '../features/m4/MapPage';
import { PressPage } from '../features/m4/PressPage';
import { SessionPage } from '../features/auth/SessionPage';
import { VergersPage } from '../features/m1/VergersPage';
import { RecoltesPage } from '../features/m1/RecoltesPage';
import { TourneesPage } from '../features/m1/TourneesPage';
import { AdminPage } from '../features/m1/AdminPage';
import { NotificationsProvider } from '../features/m2/NotificationsProvider';
import { NotificationsPage } from '../features/m2/NotificationsPage';
import { AlertesPage } from '../features/m2/AlertesPage';
import { HelpProvider } from '../features/help/HelpCenter';

export default function App() {
  return (
    <NotificationsProvider>
      <HelpProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeRedirect />} />
          <Route path="connexion" element={<SessionPage />} />
          <Route path="carte" element={<MapPage />} />

          <Route element={<RequireAuth />}>
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="operations/:section" element={<OperationsPage />} />
          </Route>

          <Route element={<RequireAuth roles={['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'ADMINISTRATEUR']} />}>
            <Route path="vergers" element={<VergersPage />} />
          </Route>

          <Route element={<RequireAuth roles={['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'ADMINISTRATEUR']} />}>
            <Route path="recoltes" element={<RecoltesPage />} />
            <Route path="alertes" element={<AlertesPage />} />
          </Route>

          <Route element={<RequireAuth roles={['RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'ADMINISTRATEUR']} />}>
            <Route path="tournees" element={<TourneesPage />} />
          </Route>

          <Route element={<RequireAuth roles={['RESPONSABLE_COLLECTE', 'ADMINISTRATEUR']} />}>
            <Route path="indicateurs" element={<DashboardPage />} />
          </Route>

          <Route element={<RequireAuth roles={['RESPONSABLE_LOGISTIQUE']} />}>
            <Route path="ressources/:section" element={<ResourcesPage />} />
          </Route>

          <Route element={<RequireAuth roles={['RESPONSABLE_PRESSOIR']} />}>
            <Route path="pressoir" element={<PressPage />} />
          </Route>

          <Route element={<RequireAuth roles={['ADMINISTRATEUR']} />}>
            <Route path="utilisateurs" element={<AdminPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </HelpProvider>
    </NotificationsProvider>
  );
}