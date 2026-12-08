import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Card } from '../../components/ui/Primitives';
import { useSession } from '../../auth/session';
import type { Role } from '../../api/types';

/** Le titre de page est porté par l'en-tête ; ce composant n'affiche que l'action principale de la page. */
export function PageTitle({ action }: { title?: string; action?: ReactNode }) {
  return action ? <div className="page-actions">{action}</div> : null;
}
export function ErrorNotice({ error, title = 'Action impossible' }: { error: unknown; title?: string }) {
  const unreachable = error instanceof TypeError || (error instanceof Error && /failed to fetch|networkerror/i.test(error.message));
  const message = unreachable ? 'Le serveur est injoignable. Réessayez dans un instant.'
    : error instanceof ApiError ? error.message
    : error instanceof Error ? error.message : 'Une erreur est survenue.';
  return <div className="notice notice-error" role="alert"><strong>{title}</strong><span>{message}</span></div>;
}
export function SuccessNotice({ children }: { children: ReactNode }) { return <div className="notice notice-success" role="status"><span>{children}</span></div>; }
export function Loading() { return <div className="loading-line"><span /> Chargement…</div>; }
export function Empty({ children = 'Aucun résultat.' }: { children?: ReactNode }) { return <div className="empty-panel">{children}</div>; }
export function PermissionNotice({ roles }: { roles: readonly Role[] }) {
  const { token } = useSession();
  void roles;
  return <Card className="permission-card"><h2>{token ? 'Accès non autorisé' : 'Connexion requise'}</h2><p>{token ? 'Cette page n’est pas accessible avec votre profil.' : 'Connectez-vous pour accéder à cette page.'}</p><Link className="button button-primary" to={token ? '/' : '/connexion'}>{token ? 'Retour à mon espace' : 'Se connecter'}</Link></Card>;
}
