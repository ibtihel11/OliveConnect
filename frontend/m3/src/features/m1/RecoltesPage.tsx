import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { m1Api } from '../../api/m1';
import type { Recolte, StatutRecolte, Verger } from '../../api/types';
import { useSession } from '../../auth/session';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';
import { STATUTS_RECOLTE, StatutBadge, fmtDate, fmtDateTime } from './shared';

const WORKFLOW: StatutRecolte[] = ['EN_ATTENTE', 'VALIDEE', 'PLANIFIEE', 'EN_COURS', 'TERMINEE'];
const emptyForm = { vergerId: '', dateSouhaitee: '', quantiteEstimee: '', urgente: false };

export function RecoltesPage() {
  const { role, token } = useSession();
  const allowed = role === 'AGRICULTEUR' || role === 'RESPONSABLE_COLLECTE' || role === 'CHEF_EQUIPE' || role === 'ADMINISTRATEUR';
  const isFarmer = role === 'AGRICULTEUR';
  const isManager = role === 'RESPONSABLE_COLLECTE';
  const [rows, setRows] = useState<Recolte[]>([]);
  const [vergers, setVergers] = useState<Verger[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [statut, setStatut] = useState<StatutRecolte | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Recolte | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Recolte | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(undefined);
    try {
      const [data, v] = await Promise.all([m1Api.recoltes({ statut: statut || undefined, page }), m1Api.vergers(0, 100)]);
      setRows(data.content); setTotal(data.totalElements); setVergers(v.content);
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [page, statut]);
  useEffect(() => { if (token && allowed) void load(); else setLoading(false); }, [load, token, allowed]);
  if (!token || !allowed) return <PermissionNotice roles={['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'ADMINISTRATEUR']} />;

  const vergerNom = (id: string) => vergers.find(v => v.id === id)?.nom ?? id;
  const closed = (r: Recolte) => r.statut === 'EN_COURS' || r.statut === 'TERMINEE' || r.statut === 'ANNULEE';
  const openCreate = () => { setEditing(null); setForm({ ...emptyForm, vergerId: vergers[0]?.id ?? '' }); setFormOpen(true); setSuccess(''); };
  const openEdit = (r: Recolte) => {
    setEditing(r); setSuccess('');
    setForm({ vergerId: r.vergerId, dateSouhaitee: r.dateSouhaitee ?? '', quantiteEstimee: String(r.quantiteEstimee), urgente: r.urgente });
    setFormOpen(true);
  };

  async function run(action: () => Promise<unknown>, message: string) {
    setError(undefined); setSuccess('');
    try { await action(); setSuccess(message); await load(); } catch (e) { setError(e); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(undefined); setSuccess('');
    const payload = { vergerId: form.vergerId, dateSouhaitee: form.dateSouhaitee || undefined, quantiteEstimee: Number(form.quantiteEstimee), urgente: form.urgente };
    try {
      if (editing) await m1Api.updateRecolte(editing.id, payload); else await m1Api.createRecolte(payload);
      setSuccess(editing ? 'Demande modifiée.' : form.urgente ? 'Demande urgente envoyée au responsable de collecte.' : 'Demande de récolte enregistrée.');
      setFormOpen(false); await load();
    } catch (err) { setError(err); } finally { setSaving(false); }
  }

  return <div className="page-enter">
    <PageTitle kicker="M1 · GESTION DES COLLECTES" title="Demandes de récolte" description={isFarmer ? 'Déclarez vos récoltes (planifiées ou urgentes) et suivez-les jusqu’à la fin de la collecte.' : 'Demandes des agriculteurs, de la validation à la fin de collecte. Les urgentes passent en premier.'} action={isFarmer ? <Button onClick={openCreate} disabled={vergers.length === 0}>Déclarer une récolte</Button> : undefined} />
    {isFarmer && vergers.length === 0 && !loading ? <div className="notice"><strong>Aucun verger.</strong><span>Enregistrez d’abord un verger pour pouvoir déclarer une récolte.</span></div> : null}
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    {formOpen && <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">{editing ? 'MODIFICATION' : 'NOUVELLE DEMANDE'}</span><h2>{editing ? 'Modifier la demande' : 'Déclarer une récolte'}</h2></div><Button variant="quiet" type="button" onClick={() => setFormOpen(false)}>Fermer</Button></div>
      <form className="form-grid" onSubmit={submit}>
        <label className="field"><span>Verger</span><select required disabled={Boolean(editing)} className="field-input" value={form.vergerId} onChange={e => setForm({ ...form, vergerId: e.target.value })}>{vergers.map(v => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>
        <label className="field"><span>Quantité estimée (kg)</span><input required type="number" min="1" step="any" className="field-input" value={form.quantiteEstimee} onChange={e => setForm({ ...form, quantiteEstimee: e.target.value })} /></label>
        <label className="field"><span>Date souhaitée{form.urgente ? ' (facultative : aujourd’hui)' : ''}</span><input required={!form.urgente} type="date" className="field-input" value={form.dateSouhaitee} onChange={e => setForm({ ...form, dateSouhaitee: e.target.value })} /></label>
        <label className="field field-check"><input type="checkbox" checked={form.urgente} onChange={e => setForm({ ...form, urgente: e.target.checked })} /><span>Demande urgente (olives à maturité)</span></label>
        <div className="form-actions"><Button disabled={saving}>{saving ? 'Envoi…' : editing ? 'Enregistrer' : 'Envoyer la demande'}</Button></div>
      </form>
    </Card>}

    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SUIVI</span><h2>{loading ? 'Lecture en cours' : `${total} demande${total === 1 ? '' : 's'}`}</h2></div>
        <label className="field compact-filter"><span>Filtrer par état</span><select className="field-input" value={statut} onChange={e => { setPage(0); setStatut(e.target.value as StatutRecolte | ''); }}><option value="">Tous les états</option>{STATUTS_RECOLTE.map(s => <option key={s}>{s}</option>)}</select></label>
      </div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty /> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Verger</th><th>Date souhaitée</th><th>Estimé (kg)</th><th>Récolté (kg)</th><th>Type</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}>
          <td><strong>{vergerNom(r.vergerId)}</strong></td><td>{fmtDate(r.dateSouhaitee)}</td><td>{r.quantiteEstimee}</td><td>{r.quantiteRecoltee ?? '—'}</td>
          <td>{r.urgente ? <Badge tone="negative">URGENTE</Badge> : <Badge>NORMALE</Badge>}</td><td><StatutBadge statut={r.statut} /></td>
          <td className="row-actions">
            <button onClick={() => setSelected(r)}>Historique</button>
            {isManager && r.statut === 'EN_ATTENTE' && <button onClick={() => void run(() => m1Api.validateRecolte(r.id), 'Demande validée, l’agriculteur est notifié.')}>Valider</button>}
            {isFarmer && !closed(r) && <button onClick={() => openEdit(r)}>Modifier</button>}
            {isFarmer && !closed(r) && <button className="danger-link" onClick={() => { if (window.confirm('Annuler cette demande de récolte ?')) void run(() => m1Api.cancelRecolte(r.id), 'Demande annulée.'); }}>Annuler</button>}
          </td>
        </tr>)}</tbody>
      </table></div>}
      <div className="pagination"><button className="button button-secondary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Précédent</button><span>{rows.length} affichées · {total} au total</span><button className="button button-secondary" disabled={(page + 1) * 20 >= total || loading} onClick={() => setPage(page + 1)}>Suivant</button></div>
    </Card>

    <Card className="workflow-card">
      <span className="eyebrow eyebrow-dark">CYCLE DE VIE</span>
      <div className="workflow-steps">{WORKFLOW.map((s, i) => <div key={s}><span>{String(i + 1).padStart(2, '0')}</span><strong>{s}</strong></div>)}</div>
      <p className="subtle-note">Une demande peut être annulée par l’agriculteur tant que la tournée n’a pas démarré.</p>
      {selected && <div className="history-table"><h3>Historique · {vergerNom(selected.vergerId)}</h3><div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Statut</th><th>Auteur</th></tr></thead><tbody>
        {selected.historiqueStatuts.map((h, i) => <tr key={i}><td>{fmtDateTime(h.date)}</td><td><StatutBadge statut={h.statut} /></td><td><code>{h.auteurId}</code></td></tr>)}
      </tbody></table></div></div>}
    </Card>
  </div>;
}
