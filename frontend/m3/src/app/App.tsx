import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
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
import { ProfilePage } from '../features/auth/ProfilePage';
import { SupervisionPage } from '../features/admin/SupervisionPage';
import { ImportsHistoryPage } from '../features/admin/ImportsHistoryPage';
import { NearbyAlertsPage } from '../features/m2/NearbyAlertsPage';
import { FarmerAlertsPage } from '../features/m2/FarmerAlertsPage';
import { NotificationsPage } from '../features/m2/NotificationsPage';

export default function App(){return <Routes><Route element={<AppShell/>}><Route index element={<DashboardPage/>}/><Route path="connexion" element={<SessionPage/>}/><Route path="profil" element={<ProfilePage/>}/><Route path="supervision/serveur" element={<SupervisionPage/>}/><Route path="supervision/imports" element={<ImportsHistoryPage/>}/><Route path="carte" element={<MapPage/>}/><Route path="indicateurs" element={<DashboardPage/>}/><Route path="pressoir" element={<PressPage/>}/><Route path="ressources/:section" element={<ResourcesPage/>}/><Route path="operations/:section" element={<OperationsPage/>}/><Route path="vergers" element={<VergersPage/>}/><Route path="recoltes" element={<RecoltesPage/>}/><Route path="tournees" element={<TourneesPage/>}/><Route path="utilisateurs" element={<AdminPage/>}/><Route path="alertes/proximite" element={<NearbyAlertsPage/>}/><Route path="alertes" element={<FarmerAlertsPage/>}/><Route path="notifications" element={<NotificationsPage/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Route></Routes>}
