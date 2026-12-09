import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { m4Api } from '../../api/m4';
import type { Pressoir, QualiteReception, Reception, RemplissageBennes, RendementVerger } from '../../api/types';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice, Loading, PageTitle } from '../common/states';
import { BarChart, nf, show } from './DashboardPage';

const QUALITES: QualiteReception[] = ['EXCELLENTE', 'BONNE', 'MOYENNE', 'MAUVAISE'];
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Tableau de bord du Responsable du pressoir.
 * Il se calcule à partir de /api/receptions et /api/pressoirs (ouverts à tout profil connecté) ;
 * les indicateurs de remplissage et de rendement s'y ajoutent seulement si le serveur les autorise à ce rôle.
 */
export function PressDashboardPage() {
  const [presses, setPresses] = useState<Pressoir[]>([]);
  const [receptions, setReceptions] = useState<Reception[]>([]);
  const [bins, setBins] = useState<RemplissageBennes>();
  const [yields, setYields] = useState<RendementVerger[]>([]);
  const [errors, setErrors] = useState<unknown[]>([]);
  const [restricted, setRestricted] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [p, r, b, y] = await Promise.allSettled([m4Api.presses(0, 100), m4Api.receptions(0, 100), m4Api.bins(), m4Api.rendement()]);
    const errs: unknown[] = [];
    if (p.status === 'fulfilled') setPresses(p.value.content); else errs.push(p.reason);
    if (r.status === 'fulfilled') setReceptions(r.value.content); else errs.push(r.reason);
    let blocked = false;
    for (const x of [b, y]) if (x.status === 'rejected') { if (x.reason instanceof ApiError && x.reason.status === 403) blocked = true; else errs.push(x.reason); }
    if (b.status === 'fulfilled') setBins(b.value);
    if (y.status === 'fulfilled') setYields(y.value);
    setRestricted(blocked); setErrors(errs); setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const stats = useMemo(() => {
    const total = receptions.reduce((s, r) => s + r.poids, 0);
    const good = receptions.filter(r => r.qualite === 'EXCELLENTE' || r.qualite === 'BONNE').length;
    const today = dayKey(new Date());
    const todayByPress = new Map<string, number>();
    receptions.filter(r => dayKey(new Date(r.dateReception)) === today).forEach(r => todayByPress.set(r.pressoirId, (todayByPress.get(r.pressoirId) ?? 0) + r.poids));
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
    const perDay = days.map(d => ({ label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }), value: receptions.filter(r => dayKey(new Date(r.dateReception)) === dayKey(d)).reduce((s, r) => s + r.poids, 0) }));
    const perQuality = QUALITES.map(q => ({ label: q, value: receptions.filter(r => r.qualite === q).length }));
    return { total, count: receptions.length, mean: receptions.length ? total / receptions.length : null, goodRate: receptions.length ? (good / receptions.length) * 100 : null, todayByPress, perDay, perQuality };
  }, [receptions]);

  if (loading && !receptions.length && !presses.length) return <Loading />;

  return <div className="page-enter">
    <PageTitle title="Indicateurs du pressoir" action={<Button variant="secondary" type="button" onClick={() => void load()} disabled={loading}>{loading ? 'Actualisation…' : 'Actualiser'}</Button>} />
    {errors.map((e, i) => <ErrorNotice key={i} error={e} />)}
    <div className="metric-grid metric-grid-four">
      <div><strong>{stats.count}</strong><span>Réceptions enregistrées</span></div>
      <div><strong>{show(stats.total || null, ' kg')}</strong><span>Poids total reçu</span></div>
      <div><strong>{show(stats.mean, ' kg')}</strong><span>Poids moyen par benne</span></div>
      <div><strong>{show(stats.goodRate, ' %')}</strong><span>Qualité bonne ou excellente</span></div>
    </div>

    <div className="chart-grid">
      <Card>
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">ARRIVAGES</span><h2>Poids reçu · 7 derniers jours</h2></div></div>
        <BarChart unit="kg" bars={stats.perDay} />
      </Card>
      <Card>
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">QUALITÉ</span><h2>Répartition par qualité</h2></div></div>
        <BarChart unit="" bars={stats.perQuality} />
      </Card>
      <Card>
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">CAPACITÉ</span><h2>Reçu aujourd’hui / capacité</h2></div></div>
        {presses.length === 0 ? <p className="subtle-note">Aucun pressoir enregistré.</p>
          : <BarChart unit="%" max={100} bars={presses.map(p => ({ label: p.nom, value: p.capaciteTraitement ? ((stats.todayByPress.get(p.id) ?? 0) / p.capaciteTraitement) * 100 : null, hint: `${nf.format(stats.todayByPress.get(p.id) ?? 0)} / ${nf.format(p.capaciteTraitement)}` }))} />}
        <p className="subtle-note">Capacité lue comme quantité journalière en kg, la même unité que les pesées.</p>
      </Card>
    </div>

    {bins && bins.parBenne.length > 0 && <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">BENNES</span><h2>Taux de remplissage par benne</h2></div><span className="badge badge-neutral">Moyenne {show(bins.tauxRemplissageMoyenPourcent, ' %')}</span></div>
      <BarChart unit="%" max={100} bars={bins.parBenne.map(b => ({ label: b.immatriculation, value: b.tauxRemplissageMoyenPourcent, hint: `${b.nombreReceptions} réception${b.nombreReceptions > 1 ? 's' : ''}` }))} />
    </Card>}
    {yields.length > 0 && <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RENDEMENT</span><h2>Réception par verger</h2></div></div>
      <BarChart unit="%" max={100} bars={yields.map(v => ({ label: v.nomVerger, value: v.tauxReceptionPourcent, hint: `${show(v.poidsRecuPressoirKg, ' kg')} reçus` }))} />
    </Card>}
    {restricted && <p className="subtle-note">Les indicateurs de remplissage et de rendement détaillés ne sont pas encore ouverts au Responsable du pressoir côté serveur (voir BACKEND-TODO.md). Les indicateurs ci-dessus sont calculés à partir de vos réceptions.</p>}

    <Card className="table-card">
      <h2>Dernières réceptions</h2>
      {receptions.length === 0 ? <p className="subtle-note">Aucune réception pour le moment.</p> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Date</th><th>Tournée</th><th>Benne</th><th>Pressoir</th><th>Poids (kg)</th><th>Qualité</th></tr></thead>
        <tbody>{[...receptions].sort((a, b) => b.dateReception.localeCompare(a.dateReception)).slice(0, 15).map(r => <tr key={r.id}>
          <td>{new Date(r.dateReception).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{r.tourneeId}</td><td>{r.benneId}</td><td>{presses.find(p => p.id === r.pressoirId)?.nom ?? r.pressoirId}</td><td>{nf.format(r.poids)}</td>
          <td><span className={`badge ${r.qualite === 'MAUVAISE' ? 'badge-negative' : r.qualite === 'MOYENNE' ? 'badge-warning' : 'badge-positive'}`}>{r.qualite}</span></td>
        </tr>)}</tbody>
      </table></div>}
    </Card>
  </div>;
}
