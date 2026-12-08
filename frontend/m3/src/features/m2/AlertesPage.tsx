import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { m2Api } from '../../api/m2';
import type { Alerte, StatutAlerte, TypeAlerte, VergerOption } from '../../api/types';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice, PageTitle, SuccessNotice } from '../common/states';
import { formatDate } from './NotificationsPage';

const TYPES: TypeAlerte[] = ['MATURITE', 'PLUIE', 'RAVAGEURS'];
const STATUTS: StatutAlerte[] = ['NOUVELLE', 'PRISE_EN_CHARGE', 'RESOLUE'];
const badge: Record<StatutAlerte, string> = { NOUVELLE: 'badge-negative', PRISE_EN_CHARGE: 'badge-warning', RESOLUE: 'badge-positive' };

function AlertTable({ alerts, actions }: { alerts: Alerte[]; actions?: (a: Alerte) => React.ReactNode }) {
  return <div className="table-wrap"><table className="data-table">
    <thead><tr><th>Création</th><th>Type</th><th>Verger</th><th>Description</th><th>Statut</th>{actions && <th>Actions</th>}</tr></thead>
    <tbody>{!alerts.length ? <tr><td colSpan={actions ? 6 : 5} className="empty-cell">Aucune alerte.</td></tr>
      : alerts.map(a => <tr key={a.id}>
        <td>{formatDate(a.dateCreation)}</td><td>{a.type}</td><td>{a.vergerId}</td>
        <td>{a.description}
          {a.historique.length > 0 && <details className="alert-history"><summary>Historique</summary>
            <ul>{a.historique.map((h, i) => <li key={i}>{formatDate(h.date)} · {h.statut}</li>)}</ul></details>}
        </td>
        <td><span className={`badge ${badge[a.statut] ?? 'badge-neutral'}`}>{a.statut}</span></td>
        {actions && <td className="row-actions">{actions(a)}</td>}
      </tr>)}</tbody>
  </table></div>;
}

/* ---------- Agriculteur : signaler + suivre ---------- */
function FarmerView() {
  const [vergers, setVergers] = useState<VergerOption[]>([]);
  const [alerts, setAlerts] = useState<Alerte[]>([]);
  const [form, setForm] = useState({ type: 'MATURITE' as TypeAlerte, vergerId: '', description: '', latitude: '', longitude: '' });
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [geoMsg, setGeoMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const load = useCallback(async () => {
    try { setAlerts(await m2Api.myAlerts()); } catch (e) { setError(e); }
  }, []);
  useEffect(() => {
    load();
    m2Api.vergers().then(v => { setVergers(v); if (v[0]) setForm(f => ({ ...f, vergerId: f.vergerId || v[0].id })); }).catch(setError);
  }, [load]);

  function locate() {
    if (!navigator.geolocation) { setGeoMsg('La géolocalisation n’est pas disponible sur cet appareil.'); return; }
    setGeoMsg('Localisation en cours…');
    navigator.geolocation.getCurrentPosition(
      p => { set('latitude', p.coords.latitude.toFixed(6)); set('longitude', p.coords.longitude.toFixed(6)); setGeoMsg('Position renseignée.'); },
      () => setGeoMsg('Position refusée ou indisponible : saisissez les coordonnées à la main.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined); setSuccess('');
    const latitude = Number(form.latitude), longitude = Number(form.longitude);
    if (form.latitude === '' || form.longitude === '' || Number.isNaN(latitude) || Number.isNaN(longitude)) { setError(new Error('Renseignez la position du verger (bouton « Utiliser ma position »).')); return; }
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) { setError(new Error('Coordonnées hors limites (latitude −90 à 90, longitude −180 à 180).')); return; }
    setBusy(true);
    try {
      await m2Api.createAlert({ type: form.type, vergerId: form.vergerId, description: form.description, latitude, longitude });
      setSuccess('Alerte envoyée. Vous serez notifié à chaque étape de son traitement.');
      setForm(f => ({ ...f, description: '' }));
      await load();
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  return <>
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}
    <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SIGNALER UN ÉVÉNEMENT</span><h2>Créer une alerte</h2></div></div>
      {!vergers.length ? <p className="subtle-note">Vous n’avez pas encore de verger. Enregistrez-en un dans « Vergers & parcelles » avant de signaler une alerte.</p> :
      <form className="form-grid" onSubmit={submit}>
        <label className="field"><span>Type</span><select className="field-input" value={form.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="field"><span>Verger</span><select className="field-input" required value={form.vergerId} onChange={e => set('vergerId', e.target.value)}>{vergers.map(v => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>
        <label className="field field-wide"><span>Description</span><textarea className="field-input" required rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Ex. : olives prêtes à récolter sur la parcelle nord" /></label>
        <label className="field"><span>Latitude</span><input className="field-input" type="number" step="any" value={form.latitude} onChange={e => set('latitude', e.target.value)} /></label>
        <label className="field"><span>Longitude</span><input className="field-input" type="number" step="any" value={form.longitude} onChange={e => set('longitude', e.target.value)} /></label>
        <div className="form-actions geo-row">
          <span className="subtle-note">{geoMsg}</span>
          <Button variant="secondary" type="button" onClick={locate}>Utiliser ma position</Button>
          <Button disabled={busy}>{busy ? 'Envoi…' : 'Envoyer l’alerte'}</Button>
        </div>
      </form>}
    </Card>
    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SUIVI</span><h2>Mes alertes</h2></div><Button variant="secondary" type="button" onClick={load}>Actualiser</Button></div>
      <AlertTable alerts={alerts} />
    </Card>
  </>;
}

/* ---------- Responsable de collecte (et lecture seule pour les autres) ---------- */
function StaffView({ canAct }: { canAct: boolean }) {
  const [alerts, setAlerts] = useState<Alerte[]>([]);
  const [statut, setStatut] = useState<StatutAlerte | ''>('');
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try { setAlerts(await m2Api.alerts(statut || undefined)); setError(undefined); } catch (e) { setError(e); }
  }, [statut]);
  useEffect(() => { load(); }, [load]);

  async function run(a: Alerte, label: string, fn: () => Promise<unknown>) {
    setBusyId(a.id); setError(undefined); setSuccess('');
    try { await fn(); setSuccess(label); await load(); } catch (e) { setError(e); } finally { setBusyId(''); }
  }

  const actions = canAct ? (a: Alerte) => <>
    {a.statut === 'NOUVELLE' && <button disabled={busyId === a.id} onClick={() => run(a, 'Alerte prise en charge.', () => m2Api.takeAlert(a.id))}>Prendre en charge</button>}
    {a.statut === 'PRISE_EN_CHARGE' && <button disabled={busyId === a.id} onClick={() => run(a, 'Alerte résolue.', () => m2Api.resolveAlert(a.id))}>Résoudre</button>}
    {a.statut !== 'RESOLUE' && <button disabled={busyId === a.id} onClick={() => run(a, 'Récolte urgente créée à partir de l’alerte.', () => m2Api.convertAlertToHarvest(a.id))}>Transformer en récolte</button>}
  </> : undefined;

  return <>
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}
    <Card className="table-card">
      <div className="card-heading">
        <div><span className="eyebrow eyebrow-dark">TRAITEMENT</span><h2>Alertes terrain</h2></div>
        <div className="inline-actions">
          <label className="field compact-filter"><span>Filtrer par état</span>
            <select className="field-input" value={statut} onChange={e => setStatut(e.target.value as StatutAlerte | '')}>
              <option value="">Tous les états</option>{STATUTS.map(s => <option key={s}>{s}</option>)}
            </select></label>
          <Button variant="secondary" type="button" onClick={load}>Actualiser</Button>
        </div>
      </div>
      <AlertTable alerts={alerts} actions={actions} />
    </Card>
  </>;
}

export function AlertesPage() {
  const { role } = useSession();
  return <div className="page-enter">
    <PageTitle title="Alertes agricoles"
      />
    {role === 'AGRICULTEUR' ? <FarmerView /> : <StaffView canAct={role === 'RESPONSABLE_COLLECTE'} />}
  </div>;
}