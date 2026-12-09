import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { m4Api } from '../../api/m4';
import { useSession } from '../../auth/session';
import type { VergerCartePublique } from '../../api/types';

export function HomePage() {
  const { token } = useSession();
  const [vergers, setVergers] = useState<VergerCartePublique[] | null>(null);

  useEffect(() => {
    let alive = true;
    m4Api.publicMap()
      .then(data => { if (alive) setVergers(Array.isArray(data) ? data : []); })
      .catch(() => { if (alive) setVergers([]); });
    return () => { alive = false; };
  }, []);

  const list = vergers ?? [];
  const levels = list.map(v => v.niveauMaturite).filter((n): n is number => typeof n === 'number');
  const average = levels.length ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) : null;
  const varieties = new Set(list.map(v => v.typeOlives).filter(Boolean)).size;

  return <div className="page-enter">
    <section className="hero-panel">
      <div className="hero-image" />
      <div className="hero-shade" />
      <div className="hero-content">
        <div className="hero-kicker">COOPÉRATIVE OLÉICOLE · SFAX</div>
        <h1>Chaque olive, <em>au bon moment</em></h1>
        <p>Suivi des vergers, planification des collectes et pesées au pressoir sur une seule plateforme.</p>
        <div className="hero-actions">
          <Link to="/carte" className="button hero-button">Carte des vergers</Link>
          {!token && <Link to="/connexion" className="button hero-ghost">Se connecter</Link>}
        </div>
      </div>
    </section>

    {vergers !== null && list.length > 0 && <>
      <div className="metric-grid">
        <div><strong>{list.length}</strong><span>vergers suivis</span></div>
        <div><strong>{average === null ? '—' : `${average} %`}</strong><span>maturité moyenne</span></div>
        <div><strong>{varieties}</strong><span>variété{varieties > 1 ? 's' : ''} d’olives</span></div>
      </div>
      <div className="home-vergers">
        {list.slice(0, 8).map(v => <Link key={v.id} to="/carte" className="home-verger">
          <strong>{v.nom}</strong>
          <span>{v.typeOlives ?? 'Variété non renseignée'}</span>
          <span className="maturity-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, v.niveauMaturite ?? 0))}%` }} /></span>
          <span>Maturité {v.niveauMaturite === null ? 'non relevée' : `${Math.round(v.niveauMaturite)} %`}</span>
        </Link>)}
      </div>
    </>}
    {vergers === null && <div className="loading-line"><span />Chargement…</div>}

    {!token && <div className="home-cta">
      <p>Adhérent de la coopérative ? Créez votre compte pour déclarer vos récoltes.</p>
      <Link to="/connexion?inscription=1" className="button button-primary">Créer un compte</Link>
    </div>}
  </div>;
}
