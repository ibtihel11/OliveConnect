import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { ApiError } from '../../api/client';
import type { HealthStatus, ImportHistorique, MetricResponse } from '../../api/types';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle } from '../common/states';

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const METRICS = {
  uptime: 'process.uptime', memUsed: 'jvm.memory.used', memMax: 'jvm.memory.max', cpu: 'process.cpu.usage',
  sysCpu: 'system.cpu.usage', threads: 'jvm.threads.live', diskFree: 'disk.free', diskTotal: 'disk.total', http: 'http.server.requests',
} as const;
type MetricKey = keyof typeof METRICS;
const keys = Object.keys(METRICS) as MetricKey[];

const value = (m: MetricResponse | undefined, stat = 'VALUE') => m?.measurements.find(x => x.statistic === stat)?.value ?? null;
const mb = (bytes: number | null) => (bytes === null ? '—' : `${nf.format(bytes / 1048576)} Mo`);
const gb = (bytes: number | null) => (bytes === null ? '—' : `${nf.format(bytes / 1073741824)} Go`);
const pct = (ratio: number | null) => (ratio === null ? '—' : `${nf.format(ratio * 100)} %`);
function duration(seconds: number | null) {
  if (seconds === null) return '—';
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60);
  return [d ? `${d} j` : '', h || d ? `${h} h` : '', `${m} min`].filter(Boolean).join(' ');
}

function Gauge({ label, ratio, text }: { label: string; ratio: number | null; text: string }) {
  const r = ratio === null ? 0 : Math.min(1, Math.max(0, ratio));
  return <div className="kv-row">
    <div><span>{label}</span><strong>{text}</strong></div>
    <span className={`gauge${r > 0.9 ? ' is-bad' : r > 0.75 ? ' is-warn' : ''}`}><i style={{ width: `${r * 100}%` }} /></span>
  </div>;
}

function ServerPanel() {
  const [health, setHealth] = useState<HealthStatus>();
  const [healthError, setHealthError] = useState<unknown>();
  const [metrics, setMetrics] = useState<Partial<Record<MetricKey, MetricResponse>>>({});
  const [samples, setSamples] = useState<{ t: number; up: boolean }[]>([]);
  const [updated, setUpdated] = useState<Date>();
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const results = await Promise.allSettled([adminApi.health(), ...keys.map(k => adminApi.metric(METRICS[k]))]);
    const h = results[0];
    if (h.status === 'fulfilled') { setHealth(h.value); setHealthError(undefined); } else { setHealth(undefined); setHealthError(h.reason); }
    const next: Partial<Record<MetricKey, MetricResponse>> = {};
    keys.forEach((k, i) => { const r = results[i + 1]; if (r.status === 'fulfilled') next[k] = r.value as MetricResponse; });
    setMetrics(next);
    setSamples(s => [...s, { t: Date.now(), up: h.status === 'fulfilled' && h.value.status === 'UP' }].slice(-60));
    setUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 10_000); return () => window.clearInterval(id); }, [load]);

  if (loading) return <Loading />;
  const up = health?.status === 'UP';
  const availability = samples.length ? (samples.filter(s => s.up).length / samples.length) * 100 : null;
  const memUsed = value(metrics.memUsed), memMax = value(metrics.memMax);
  const diskFree = value(metrics.diskFree), diskTotal = value(metrics.diskTotal);
  const requests = value(metrics.http, 'COUNT'), totalTime = value(metrics.http, 'TOTAL_TIME');
  const noMetrics = Object.keys(metrics).length === 0;

  return <>
    {healthError ? <ErrorNotice error={healthError} title="Supervision indisponible" /> : null}
    {noMetrics && !healthError ? <div className="notice"><strong>Métriques non exposées</strong><span>Vérifiez <code>management.endpoints.web.exposure.include=health,info,metrics</code> et l’autorisation de <code>/actuator/**</code> pour l’administrateur.</span></div> : null}
    <Card>
      <div className="card-heading">
        <div className="status-hero">
          <span className={`status-dot ${healthError ? 'is-down' : up ? 'is-up' : 'is-down'}`} />
          <div><span className="eyebrow eyebrow-dark">ÉTAT DU SERVEUR</span><h2>{healthError ? 'Injoignable' : up ? 'En service' : `Dégradé (${health?.status ?? 'inconnu'})`}</h2></div>
        </div>
        <div className="inline-actions">
          <span className="subtle-note">{updated ? `Actualisé à ${updated.toLocaleTimeString('fr-FR')} · toutes les 10 s` : ''}</span>
          <Button variant="secondary" type="button" onClick={() => void load()}>Actualiser</Button>
        </div>
      </div>
      {health?.components && <div className="component-list">{Object.entries(health.components).map(([name, c]) =>
        <span key={name} className={`badge ${c.status === 'UP' ? 'badge-positive' : 'badge-negative'}`}>{name} · {c.status}</span>)}</div>}
    </Card>

    <div className="metric-grid metric-grid-four">
      <div><strong>{availability === null ? '—' : `${nf.format(availability)} %`}</strong><span>Disponibilité (session · {samples.length} relevé{samples.length > 1 ? 's' : ''})</span></div>
      <div><strong>{duration(value(metrics.uptime))}</strong><span>Temps de fonctionnement</span></div>
      <div><strong>{requests === null ? '—' : nf.format(requests)}</strong><span>Requêtes HTTP traitées</span></div>
      <div><strong>{requests && totalTime !== null ? `${nf.format((totalTime / requests) * 1000)} ms` : '—'}</strong><span>Temps de réponse moyen</span></div>
    </div>

    <Card>
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RESSOURCES</span><h2>Consommation</h2></div></div>
      <div className="kv-list">
        <Gauge label="Mémoire JVM" ratio={memUsed !== null && memMax && memMax > 0 ? memUsed / memMax : null} text={`${mb(memUsed)} / ${memMax && memMax > 0 ? mb(memMax) : '—'}`} />
        <Gauge label="CPU du processus" ratio={value(metrics.cpu)} text={pct(value(metrics.cpu))} />
        <Gauge label="CPU du système" ratio={value(metrics.sysCpu)} text={pct(value(metrics.sysCpu))} />
        <Gauge label="Disque" ratio={diskFree !== null && diskTotal ? 1 - diskFree / diskTotal : null} text={`${gb(diskFree)} libres sur ${gb(diskTotal)}`} />
        <div className="kv-row"><div><span>Threads actifs</span><strong>{value(metrics.threads) === null ? '—' : nf.format(value(metrics.threads)!)}</strong></div></div>
      </div>
    </Card>
  </>;
}

function ImportsPanel() {
  const [rows, setRows] = useState<ImportHistorique[]>([]);
  const [error, setError] = useState<unknown>();
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError(undefined); setMissing(false);
    try { setRows(await adminApi.importHistory()); }
    catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 405)) setMissing(true); else setError(e); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const sum = (f: (r: ImportHistorique) => number) => rows.reduce((s, r) => s + f(r), 0);
  const date = (v: string) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? v : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };

  return <>
    {error ? <ErrorNotice error={error} /> : null}
    {missing ? <div className="notice"><strong>Historique des imports non disponible</strong><span>Le serveur n’expose pas encore <code>GET /api/ressources/import/historique</code> (voir BACKEND-TODO.md). Dès que M3 l’ajoute, cette page s’alimente toute seule.</span></div> : null}
    <div className="metric-grid">
      <div><strong>{rows.length}</strong><span>Imports enregistrés</span></div>
      <div><strong>{nf.format(sum(r => r.nombreImportes))}</strong><span>Lignes importées</span></div>
      <div><strong>{nf.format(sum(r => r.nombreRejetes))}</strong><span>Lignes rejetées</span></div>
    </div>
    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">DONNÉES EXTERNES</span><h2>Derniers imports</h2></div><Button variant="secondary" type="button" onClick={() => void load()}>Actualiser</Button></div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty>Aucun import enregistré.</Empty> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Date</th><th>Fichier</th><th>Auteur</th><th>Lignes</th><th>Importées</th><th>Rejetées</th><th>Rejets</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.id ?? `${r.date}-${i}`}>
          <td>{date(r.date)}</td><td>{r.fichier ?? '—'}</td><td>{r.auteur ?? '—'}</td><td>{r.totalLignes}</td><td>{r.nombreImportes}</td>
          <td><span className={`badge ${r.nombreRejetes ? 'badge-warning' : 'badge-positive'}`}>{r.nombreRejetes}</span></td>
          <td>{r.erreurs && r.erreurs.length > 0 ? <details className="alert-history"><summary>Détail</summary><ul>{r.erreurs.map(e => <li key={e.ligne}>Ligne {e.ligne} · {e.motif}</li>)}</ul></details> : '—'}</td>
        </tr>)}</tbody>
      </table></div>}
    </Card>
  </>;
}

/** Administrateur : supervision du serveur (Actuator) et des imports de données externes. */
export function SupervisionPage() {
  const { section = 'serveur' } = useParams();
  if (section !== 'serveur' && section !== 'imports') return <Navigate to="/supervision/serveur" replace />;
  return <div className="page-enter">
    <PageTitle title="Supervision" />
    <div className="tab-row">
      <Link to="/supervision/serveur" className={`button button-${section === 'serveur' ? 'primary' : 'secondary'}`}>Serveur</Link>
      <Link to="/supervision/imports" className={`button button-${section === 'imports' ? 'primary' : 'secondary'}`}>Imports</Link>
    </div>
    {section === 'serveur' ? <ServerPanel /> : <ImportsPanel />}
  </div>;
}
