import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from './session';
import { homeFor } from './access';
import type { Role } from '../api/types';
import { PermissionNotice } from '../features/common/states';
import { HomePage } from '../features/home/HomePage';

/** Bloque l'accès si non connecté (→ /connexion) ou si le rôle n'est pas autorisé. */
export function RequireAuth({ roles }: { roles?: readonly Role[] }) {
  const { token, role } = useSession();
  const location = useLocation();
  if (!token) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (roles && (!role || !roles.includes(role))) return <PermissionNotice roles={[...roles]} />;
  return <Outlet />;
}

/** "/" : visiteur → page d'accueil publique ; connecté → page d'accueil de son rôle. */
export function HomeRedirect() {
  const { token, role } = useSession();
  if (!token) return <HomePage />;
  return <Navigate to={homeFor(role)} replace />;
}
