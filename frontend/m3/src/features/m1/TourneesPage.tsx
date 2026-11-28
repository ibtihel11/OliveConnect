import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { m1Api } from '../../api/m1';
import type { Recolte, StatutTournee, StatutVerger, Tournee, UtilisateurResume, Verger } from '../../api/types';
import { useSession } from '../../auth/session';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';
import { STATUTS_TOURNEE, STATUTS_VERGER, StatutBadge, fmtDateTime, toIsoDateTime } from './shared';

export function TourneesPage() {
  const { role, token, subject } = useSession();
  const allowed = role === 'RESPONSABLE_COLLECTE' || role === 'CHEF_EQUIPE' || role === 'ADMINISTRATEUR';
  const isManager = role === 'RESPONSABLE_COLLECTE';
  const isChief = role === 'CHEF_EQUIPE';
  const [rows, setRows] = useState<Tournee[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [statut, setStatut] = useState<StatutTournee | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [detail, setDetail] = useState<Tournee | null>(null);
  const [vergers, setVergers] = useState<Verger[]>([]);
  // composition (responsable de collecte)
  const [formOpen, setFormOpen] = useState(false);
  const [chefs, setChefs] = useState<UtilisateurResume[]>([]);
  const [validated, setValidated] = useState<Recolte[]>([]);
  const [form, setForm] = useState({ dateDebut: '', dateFin: '', chefEquipeId: '', recolteIds: [] as string[] });
  const [saving, setSaving] = useState(false);
  // avancement (chef d'équipe)
  const [qty, setQty] = useState<Record<string, string>>({});
  const [vergerStatut, setVergerStatut] = useState<Record<string, StatutVerger | ''>>({});

  const load = useCallback(async () => {
    setLoading(true); setError(undefined);
    try {
      const [data, v] = await Promise.all([m1Api.tournees(page, statut || undefined), m1Api.vergers(0, 100)]);
      setRows(data.content); setTotal(data.totalElements); setVergers(v.content);
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [page, statut]);
  useEffect(() => { if (token && allowed) void load(); else setLoading(false); }, [load, token, allowed]);
  if (!token || !allowed) return <PermissionNotice roles={['RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'ADMINISTRATEUR']} />;

  const vergerNom = (id: string) => vergers.find(v => v.id === id)?.nom ?? id;

  async function openCompose() {
    setError(undefined); setSuccess('');
    try {
      const [c, r] = await Promise.all([m1Api.chefsEquipe(), m1Api.recoltes({ statut: 'VALIDEE', size: 100 })]);
      setChefs(c); setValidated(r.content);
      setForm({ dateDebut: '', dateFin: '', chefEquipeId: c[0]?.id ?? '', recolteIds: [] });
      setFormOpen(true);
    } catch (e) { setError(e); }
  }

  async function open(id: string) {
    setError(undefined);
    try {
      const t = await m1Api.tournee(id);
      setDetail(t);
      setQty(Object.fromEntries((t.recoltes ?? []).map(r => [r.id, r.quantiteRecoltee == null ? '' : String(r.quantiteRecoltee)])));
      setVergerStatut({});
    } catch (e) { setError(e); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(undefined); setSuccess('');
    try {
      const t = await m1Api.createTournee({ dateDebut: toIsoDateTime(form.dateDebut)!, dateFin: toIsoDateTime(form.dateFin), chefEquipeId: form.chefEquipeId, recolteIds: form.recolteIds });
      setSuccess('Tournée planifiée : les agriculteurs concernés sont notifiés.'); setFormOpen(false); await load(); await open(t.id);
    } catch (err) { setError(err); } finally { setSaving(false); }
  }

  async function progress(t: Tournee, finish: boolean) {
    setError(undefined); setSuccess('');
    const items = (t.recoltes ?? []).map(r => ({
      recolteId: r.id,
      quantiteRecoltee: qty[r.id] !== undefined && qty[r.id] !== '' ? Number(qty[r.id]) : undefined,
      statutVerger: (vergerStatut[r.id] || undefined) as StatutVerger | undefined,
    })).filter(i => i.quantiteRecoltee !== undefined || i.statutVerger !== undefined);
    const body = {
      statut: finish ? 'TERMINEE' as const : t.statut === 'PLANIFIEE' ? 'EN_COURS' as const : undefined,
      recoltes: items.length ? items : undefined,
    };
    try {
      const updated = await m1Api.updateTourneeProgress(t.id, body);
      setDetail(updated); setSuccess(finish ? 'Tournée terminée.' : t.statut === 'PLANIFIEE' ? 'Tournée démarrée.' : 'Avancement enregistré.'); await load();
    } catch (e) { setError(e); }
  }

  async function cancel(t: Tournee) {
    if (!window.confirm('Annuler cette tournée ? Ses récoltes redeviendront replanifiables.')) return;
    setError(undefined);
    try { setDetail(await m1Api.cancelTournee(t.id)); setSuccess('Tournée annulée.'); await load(); } catch (e) { setError(e); }
  }

  const toggle = (id: string) => setForm({ ...form, recolteIds: form.recolteIds.includes(id) ? form.recolteIds.filter(x => x !== id) : [...form.recolteIds, id] });
  const mine = detail && isChief && detail.chefEquipeId === subject;
  const editable = detail && (detail.statut === 'PLANIFIEE' || detail.statut === 'EN_COURS');

  return <div className="page-enter">
    <PageTitle kicker="M1 · GESTION DES COLLECTES" title="Tournées de collecte" description={isChief ? 'Vos tournées : démarrez, saisissez les quantités récoltées et terminez.' : 'Constituez les tournées à partir des récoltes validées ; les urgentes passent en tête.'} action={isManager ? <Button onClick={() => void openCompose()}>Composer une tournée</Button> : undefined} />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    {formOpen && <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">PLANIFICATION</span><h2>Composer une tournée</h2></div><Button variant="quiet" type="button" onClick={() => setFormOpen(false)}>Fermer</Button></div>
      <form className="form-grid" onSubmit={submit}>
        <label className="field"><span>Début</span><input required type="datetime-local" className="field-input" value={form.dateDebut} onChange={e => setForm({ ...form, dateDebut: e.target.value })} /></label>
        <label className="field"><span>Fin prévue (facultative)</span><input type="datetime-local" className="field-input" value={form.dateFin} onChange={e => setForm({ ...form, dateFin: e.target.value })} /></label>
        <label className="field"><span>Chef d’équipe</span><select required className="field-input" value={form.chefEquipeId} onChange={e => setForm({ ...form, chefEquipeId: e.target.value })}>{chefs.map(c => <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>)}</select></label>
        <div className="field-wide"><div className="eyebrow eyebrow-dark">RÉCOLTES VALIDÉES À REGROUPER</div>
          {validated.length === 0 ? <Empty>Aucune récolte validée disponible. Validez d’abord des demandes.</Empty> : validated.map(r => <label className="field field-check" key={r.id}>
            <input type="checkbox" checked={form.recolteIds.includes(r.id)} onChange={() => toggle(r.id)} />
            <span>{vergerNom(r.vergerId)} · {r.quantiteEstimee} kg {r.urgente ? '· URGENTE' : ''}</span>
          </label>)}
        </div>
        <div className="form-actions"><Button disabled={saving || form.recolteIds.length === 0 || !form.chefEquipeId}>{saving ? 'Planification…' : 'Créer la tournée'}</Button></div>
      </form>
    </Card>}

    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">CALENDRIER</span><h2>{loading ? 'Lecture en cours' : `${total} tournée${total === 1 ? '' : 's'}`}</h2></div>
        <label className="field compact-filter"><span>Filtrer par état</span><select className="field-input" value={statut} onChange={e => { setPage(0); setStatut(e.target.value as StatutTournee | ''); }}><option value="">Tous les états</option>{STATUTS_TOURNEE.map(s => <option key={s}>{s}</option>)}</select></label>
      </div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty /> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Début</th><th>Fin</th><th>Récoltes</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(t => <tr key={t.id}><td>{fmtDateTime(t.dateDebut)}</td><td>{fmtDateTime(t.dateFin)}</td><td>{t.recolteIds.length}</td><td><StatutBadge statut={t.statut} /></td>
          <td className="row-actions"><button onClick={() => void open(t.id)}>Détail</button></td></tr>)}</tbody>
      </table></div>}
      <div className="pagination"><button className="button button-secondary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Précédent</button><span>{rows.length} affichées · {total} au total</span><button className="button button-secondary" disabled={(page + 1) * 20 >= total || loading} onClick={() => setPage(page + 1)}>Suivant</button></div>
    </Card>

    {detail && <Card className="workflow-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">DÉTAIL DE LA TOURNÉE</span><h2>{fmtDateTime(detail.dateDebut)} <StatutBadge statut={detail.statut} /></h2></div><Button variant="quiet" onClick={() => setDetail(null)}>Fermer</Button></div>
      <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Verger</th><th>Estimé (kg)</th><th>Type</th><th>Statut</th><th>Récolté (kg)</th>{mine && editable && <th>Statut du verger</th>}</tr></thead>
        <tbody>{(detail.recoltes ?? []).map(r => <tr key={r.id}>
          <td><strong>{vergerNom(r.vergerId)}</strong></td><td>{r.quantiteEstimee}</td>
          <td>{r.urgente ? <Badge tone="negative">URGENTE</Badge> : <Badge>NORMALE</Badge>}</td><td><StatutBadge statut={r.statut} /></td>
          <td>{mine && detail.statut === 'EN_COURS' ? <input type="number" min="0" step="any" className="field-input" value={qty[r.id] ?? ''} onChange={e => setQty({ ...qty, [r.id]: e.target.value })} /> : r.quantiteRecoltee ?? '—'}</td>
          {mine && editable && <td>{detail.statut === 'EN_COURS' ? <select className="field-input" value={vergerStatut[r.id] ?? ''} onChange={e => setVergerStatut({ ...vergerStatut, [r.id]: e.target.value as StatutVerger | '' })}><option value="">(automatique)</option>{STATUTS_VERGER.map(s => <option key={s}>{s}</option>)}</select> : '—'}</td>}
        </tr>)}</tbody>
      </table></div>
      <div className="pending-action-row">
        {mine && detail.statut === 'PLANIFIEE' && <Button onClick={() => void progress(detail, false)}>Démarrer la tournée</Button>}
        {mine && detail.statut === 'EN_COURS' && <><Button variant="secondary" onClick={() => void progress(detail, false)}>Enregistrer l’avancement</Button><Button onClick={() => void progress(detail, true)}>Terminer la tournée</Button></>}
        {isManager && detail.statut === 'PLANIFIEE' && <Button variant="secondary" onClick={() => void cancel(detail)}>Annuler la tournée</Button>}
      </div>
      {mine && detail.statut === 'EN_COURS' && <p className="subtle-note">Pour terminer, chaque récolte doit avoir une quantité récoltée. Sans choix, le verger passe automatiquement à RECOLTE_TERMINEE.</p>}
    </Card>}
  </div>;
}
