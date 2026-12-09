import { useCallback, useEffect, useState } from 'react';
import { m4Api } from '../../api/m4';
import { useSession } from '../../auth/session';
import type { DelaisDashboard, RendementVerger, RemplissageBennes } from '../../api/types';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice, Loading, PageTitle, PermissionNotice } from '../common/states';

type Bar = { label: string; value: number | null; hint?: string };

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const show = (v: number | null | undefined, suffix = '') => (v === null || v === undefined ? '—' : `${nf.format(v)}${suffix}`);

/** Diagramme à barres horizontales, sans dépendance : largeur proportionnelle à la valeur maximale. */
function BarChart({ bars, unit, max }: { bars: Bar[]; unit: string; max?: number }) {
  const ceiling = max ?? Math.max(1, ...bars.map(b => b.value ?? 0));
  return <ul className="bar-chart" role="list">
    {bars.map(b => <li key={b.label}>
      <span className="bar-label" title={b.label}>{b.label}</span>
      <span className="bar-track"><i style={{ width: `${Math.min(100, ((b.value ?? 0) / ceiling) * 100)}%` }} /></span>
      <span className="bar-value">{show(b.value, ` ${unit}`)}{b.hint ? <small>{b.hint}</small> : null}</span>
    </li>)}
  </ul>;
}

export function DashboardPage() {
  const { role, token } = useSession();
  const canRead = role === 'RESPONSABLE_COLLECTE' || role === 'ADMINISTRATEUR';
  const [yieldRows, setYield] = useState<RendementVerger[]>([]);
  const [delay, setDelay] = useState<DelaisDashboard>();
  const [bins, setBins] = useState<RemplissageBennes>();
  const [errors, setErrors] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([m4Api.rendement(), m4Api.delays(), m4Api.bins()]);
    if (results[0].status === 'fulfilled') setYield(results[0].value);
    if (results[1].status === 'fulfilled') setDelay(results[1].value);
    if (results[2].status === 'fulfilled') setBins(results[2].value);
    setErrors(results.flatMap(r => (r.status === 'rejected' ? [r.reason] : [])));
    setLoading(false);
  }, []);
  useEffect(() => { if (token && canRead) void load(); }, [load, token, canRead]);

  if (!token || !canRead) return <PermissionNotice roles={['RESPONSABLE_COLLECTE', 'ADMINISTRATEUR']} />;

  const totalHarvest = yieldRows.reduce((s, v) => s + (v.quantiteRecolteeKg ?? 0), 0);
  const yields = yieldRows.map(v => v.rendementKgParHa).filter((n): n is number => n !== null);
  const meanYield = yields.length ? yields.reduce((a, b) => a + b, 0) / yields.length : null;

  return <div className="page-enter">
    <PageTitle title="La saison en données"
      action={<Button variant="secondary" type="button" onClick={() => void load()} disabled={loading}>{loading ? 'Actualisation…' : 'Actualiser'}</Button>} />
    {errors.map((e, i) => <ErrorNotice key={i} error={e} />)}
    {loading && !yieldRows.length && !delay && !bins ? <Loading /> : <>
      <div className="metric-grid metric-grid-four">
        <div><strong>{show(delay?.nombreRecoltes)}</strong><span>Récoltes suivies</span></div>
        <div><strong>{show(delay?.delaiMoyenJours)}</strong><span>Délai moyen · jours</span></div>
        <div><strong>{show(totalHarvest || null, ' kg')}</strong><span>Total récolté</span></div>
        <div><strong>{show(bins?.tauxRemplissageMoyenPourcent, ' %')}</strong><span>Remplissage moyen des bennes</span></div>
      </div>

      <div className="chart-grid">
        <Card>
          <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RENDEMENT</span><h2>Rendement par verger</h2></div>{meanYield !== null && <span className="badge badge-neutral">Moyenne {show(meanYield, ' kg/ha')}</span>}</div>
          {yieldRows.length === 0 ? <p className="subtle-note">Aucune mesure pour le moment.</p>
            : <BarChart unit="kg/ha" bars={yieldRows.map(v => ({ label: v.nomVerger, value: v.rendementKgParHa, hint: v.superficie ? `${nf.format(v.superficie)} ha` : undefined }))} />}
        </Card>
        <Card>
          <div className="card-heading"><div><span className="eyebrow eyebrow-dark">DÉLAIS</span><h2>Délai de collecte par verger</h2></div>{delay && <span className="badge badge-neutral">Min {show(delay.delaiMinJours)} · Max {show(delay.delaiMaxJours)} j</span>}</div>
          {!delay || delay.parVerger.length === 0 ? <p className="subtle-note">Aucune mesure pour le moment.</p>
            : <BarChart unit="j" bars={delay.parVerger.map(v => ({ label: v.nomVerger, value: v.delaiMoyenJours, hint: `${v.nombreRecoltes} récolte${v.nombreRecoltes > 1 ? 's' : ''}` }))} />}
          {delay && delay.parType.length > 0 && <p className="subtle-note">{delay.parType.map(t => `${t.urgente ? 'Urgentes' : 'Normales'} : ${show(t.delaiMoyenJours, ' j')} (${t.nombreRecoltes})`).join(' · ')}</p>}
        </Card>
        <Card>
          <div className="card-heading"><div><span className="eyebrow eyebrow-dark">BENNES</span><h2>Taux de remplissage par benne</h2></div>{bins && <span className="badge badge-neutral">{bins.nombreReceptions} réception{bins.nombreReceptions > 1 ? 's' : ''}</span>}</div>
          {!bins || bins.parBenne.length === 0 ? <p className="subtle-note">Aucune mesure pour le moment.</p>
            : <BarChart unit="%" max={100} bars={bins.parBenne.map(b => ({ label: b.immatriculation, value: b.tauxRemplissageMoyenPourcent, hint: `max ${show(b.tauxRemplissageMaxPourcent, ' %')}` }))} />}
        </Card>
      </div>

      <Card className="table-card">
        <h2>Détail par verger</h2>
        {yieldRows.length === 0 ? <p className="subtle-note">Aucune donnée.</p> : <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Verger</th><th>Superficie (ha)</th><th>Récolté (kg)</th><th>Reçu au pressoir (kg)</th><th>Rendement (kg/ha)</th><th>Réception</th><th>Tournées</th></tr></thead>
          <tbody>{yieldRows.map(v => <tr key={v.vergerId}><td><strong>{v.nomVerger}</strong></td><td>{show(v.superficie)}</td><td>{show(v.quantiteRecolteeKg)}</td><td>{show(v.poidsRecuPressoirKg)}</td><td>{show(v.rendementKgParHa)}</td><td>{show(v.tauxReceptionPourcent, ' %')}</td><td>{v.nombreTournees}</td></tr>)}</tbody>
        </table></div>}
      </Card>
    </>}
  </div>;
}
