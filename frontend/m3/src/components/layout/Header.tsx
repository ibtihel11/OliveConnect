import { Link, useLocation } from 'react-router-dom';
import { roleLabels } from '../../auth/access';
import { useSession } from '../../auth/session';
import { HelpButton } from '../../features/help/HelpCenter';
import { Icon } from '../icons/Icon';

const titles: Record<string, string> = {
  '/': 'Accueil', '/vergers': 'Vergers & parcelles', '/recoltes': 'Demandes de récolte', '/tournees': 'Tournées de collecte',
  '/alertes': 'Alertes agricoles', '/notifications': 'Notifications', '/carte': 'Carte des vergers', '/indicateurs': 'Indicateurs',
  '/pressoir': 'Pressoir & réceptions', '/connexion': 'Connexion', '/utilisateurs': 'Comptes & variétés',
};
const routeTitles: Record<string, string> = {
  ouvriers: 'Ouvriers', tracteurs: 'Tracteurs', bennes: 'Bennes', materiels: 'Matériels', disponibilites: 'Disponibilités',
  affectations: 'Affectations', calendrier: 'Calendrier', stocks: 'Stocks bas', import: 'Import des ressources',
};

function sectionOf(pathname: string) {
  if (pathname.startsWith('/ressources/') || pathname.startsWith('/operations/')) return 'Ressources';
  if (['/vergers', '/recoltes', '/tournees'].includes(pathname)) return 'Collectes';
  if (pathname === '/utilisateurs') return 'Administration';
  if (['/alertes', '/notifications'].includes(pathname)) return 'Alertes';
  if (['/carte', '/indicateurs', '/pressoir'].includes(pathname)) return 'Suivi';
  return 'Accueil';
}

export function Header() {
  const { pathname } = useLocation();
  const { role, token } = useSession();
  const key = pathname.split('/').at(-1) ?? '';
  const title = titles[pathname] ?? routeTitles[key] ?? 'OliveConnect';
  return <header className="pagebar">
    <div className="pagebar-title"><div className="breadcrumb"><span>OLIVECONNECT</span><Icon name="chevron" /><span>{sectionOf(pathname)}</span></div><h1>{title}</h1></div>
    <div className="pagebar-tools">
      <HelpButton />
      <Link to="/connexion" className="session-indicator"><span className={`session-light${token ? ' is-online' : ''}`} /><span>{token ? (role ? roleLabels[role] : 'Connecté') : 'Non connecté'}</span><Icon name="arrow" /></Link>
    </div>
  </header>;
}
