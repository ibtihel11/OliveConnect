import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { m1Api } from '../../api/m1';
import type { ParcelleDto, StatutVerger, Variete, Verger } from '../../api/types';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';
import { STATUTS_VERGER, StatutBadge } from './shared';

type FormState = { nom: string; adresse: string; superficie: string; latitude: string; longitude: string; varieteDominanteId: string; parcelles: { id?: string; nom: string; superficie: string; varieteId: string }[] };
const emptyForm = (varieteId = ''): FormState => ({ nom: '', adresse: '', superficie: '', latitude: '', longitude: '', varieteDominanteId: varieteId, parcelles: [{ nom: 'Parcelle A', superficie: '', varieteId }] });

export function VergersPage() {
  const { role, token } = useSession();
  const allowed = role === 'AGRICULTEUR' || role === 'RESPONSABLE_COLLECTE' || role === 'ADMINISTRATEUR';
  const isFarmer = role === 'AGRICULTEUR';
  const [rows, setRows] = useState<Verger[]>([]);
  const [varietes, setVarietes] = useState<Variete[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [statut, setStatut] = useState<StatutVerger | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Verger | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(undefined);
    try {
      const [data, vars] = await Promise.all([m1Api.vergers(page, 20, statut || undefined), m1Api.varietes()]);
      setRows(data.content); setTotal(data.totalElements); setVarietes(vars);
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [page, statut]);
  useEffect(() => { if (token && allowed) void load(); else setLoading(false); }, [load, token, allowed]);
  if (!token || !allowed) return <PermissionNotice roles={['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'ADMINISTRATEUR']} />;

  const varieteNom = (id: string) => varietes.find(v => v.id === id)?.nom ?? id;
  const openCreate = () => { setEditing(null); setForm(emptyForm(varietes[0]?.id ?? '')); setFormOpen(true); setSuccess(''); };
  const openEdit = (v: Verger) => {
    setEditing(v); setSuccess('');
    setForm({
      nom: v.nom, adresse: v.adresse, superficie: String(v.superficie), latitude: String(v.latitude ?? ''), longitude: String(v.longitude ?? ''),
      varieteDominanteId: v.varieteDominanteId,
      parcelles: v.parcelles.map(p => ({ id: p.id, nom: p.nom, superficie: String(p.superficie), varieteId: p.varieteId })),
    });
    setFormOpen(true);
  };
  const setParcelle = (i: number, patch: Partial<FormState['parcelles'][number]>) =>
    setForm({ ...form, parcelles: form.parcelles.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  const locate = () => navigator.geolocation?.getCurrentPosition(
    pos => setForm(f => ({ ...f, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })),
    () => setError(new Error('Position indisponible : saisissez latitude et longitude à la main.')),
  );

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(undefined); setSuccess('');
    const parcelles: ParcelleDto[] = form.parcelles.map(p => ({ id: p.id, nom: p.nom, superficie: Number(p.superficie), varieteId: p.varieteId }));
    const payload = {
      nom: form.nom, adresse: form.adresse, superficie: Number(form.superficie), latitude: Number(form.latitude),
      longitude: Number(form.longitude), varieteDominanteId: form.varieteDominanteId, parcelles,
    };
    try {
      if (editing) await m1Api.updateVerger(editing.id, payload); else await m1Api.createVerger(payload);
      setSuccess(editing ? 'Verger mis à jour.' : 'Verger enregistré.'); setFormOpen(false); await load();
    } catch (err) { setError(err); } finally { setSaving(false); }
  }

  return <div className="page-enter">
    <PageTitle kicker="M1 · GESTION DES COLLECTES" title="Vergers & parcelles" description={isFarmer ? 'Vos exploitations, leurs parcelles et leur variété d’olives.' : 'Tous les vergers de la coopérative (lecture seule).'} action={isFarmer ? <Button onClick={openCreate} disabled={varietes.length === 0}>Ajouter un verger</Button> : undefined} />
    {isFarmer && varietes.length === 0 && !loading ? <div className="notice"><strong>Aucune variété disponible.</strong><span>L’administrateur doit d’abord créer le référentiel des variétés d’olives.</span></div> : null}
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    {formOpen && <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">{editing ? 'MODIFICATION' : 'FICHE EXPLOITATION'}</span><h2>{editing ? `Modifier ${editing.nom}` : 'Nouveau verger'}</h2></div><Button variant="quiet" type="button" onClick={() => setFormOpen(false)}>Fermer</Button></div>
      <form className="form-grid" onSubmit={submit}>
        <label className="field"><span>Nom</span><input required className="field-input" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} /></label>
        <label className="field"><span>Adresse</span><input required className="field-input" value={form.adresse} onChange={e => setForm({ ...form, adresse: e.target.value })} /></label>
        <label className="field"><span>Superficie (ha)</span><input required type="number" min="0.01" step="any" className="field-input" value={form.superficie} onChange={e => setForm({ ...form, superficie: e.target.value })} /></label>
        <label className="field"><span>Variété dominante</span><select required className="field-input" value={form.varieteDominanteId} onChange={e => setForm({ ...form, varieteDominanteId: e.target.value })}>{varietes.map(v => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>
        <label className="field"><span>Latitude</span><input required type="number" min="-90" max="90" step="any" className="field-input" value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} /></label>
        <label className="field"><span>Longitude</span><input required type="number" min="-180" max="180" step="any" className="field-input" value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} /></label>
        <div className="form-actions"><Button variant="secondary" type="button" onClick={locate}>Utiliser ma position</Button></div>

        <div className="field-wide"><div className="eyebrow eyebrow-dark">PARCELLES (au moins une)</div></div>
        {form.parcelles.map((p, i) => <div className="field-wide form-grid" key={i}>
          <label className="field"><span>Parcelle {i + 1} · nom</span><input required className="field-input" value={p.nom} onChange={e => setParcelle(i, { nom: e.target.value })} /></label>
          <label className="field"><span>Superficie (ha)</span><input required type="number" min="0.01" step="any" className="field-input" value={p.superficie} onChange={e => setParcelle(i, { superficie: e.target.value })} /></label>
          <label className="field"><span>Variété</span><select required className="field-input" value={p.varieteId} onChange={e => setParcelle(i, { varieteId: e.target.value })}>{varietes.map(v => <option key={v.id} value={v.id}>{v.nom}</option>)}</select></label>
          <div className="form-actions"><Button variant="quiet" type="button" disabled={form.parcelles.length === 1} onClick={() => setForm({ ...form, parcelles: form.parcelles.filter((_, k) => k !== i) })}>Retirer</Button></div>
        </div>)}
        <div className="form-actions"><Button variant="secondary" type="button" onClick={() => setForm({ ...form, parcelles: [...form.parcelles, { nom: `Parcelle ${String.fromCharCode(65 + form.parcelles.length)}`, superficie: '', varieteId: form.varieteDominanteId }] })}>Ajouter une parcelle</Button></div>
        <div className="form-actions"><Button disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer le verger'}</Button></div>
      </form>
    </Card>}

    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SUIVI</span><h2>{loading ? 'Lecture en cours' : `${total} verger${total === 1 ? '' : 's'}`}</h2></div>
        <label className="field compact-filter"><span>Filtrer par état</span><select className="field-input" value={statut} onChange={e => { setPage(0); setStatut(e.target.value as StatutVerger | ''); }}><option value="">Tous les états</option>{STATUTS_VERGER.map(s => <option key={s}>{s}</option>)}</select></label>
      </div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty>{isFarmer ? 'Aucun verger enregistré pour le moment.' : undefined}</Empty> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Nom</th><th>Adresse</th><th>Superficie (ha)</th><th>Variété</th><th>Parcelles</th><th>Maturité</th><th>Statut</th>{isFarmer && <th>Actions</th>}</tr></thead>
        <tbody>{rows.map(v => {
          const dernier = v.derniersReleves[v.derniersReleves.length - 1];
          return <tr key={v.id}>
            <td><strong>{v.nom}</strong></td><td>{v.adresse}</td><td>{v.superficie}</td><td>{varieteNom(v.varieteDominanteId)}</td>
            <td>{v.parcelles.length}</td><td>{dernier ? `${dernier.niveauMaturite} %` : '—'}</td><td><StatutBadge statut={v.statut} /></td>
            {isFarmer && <td className="row-actions"><button onClick={() => openEdit(v)}>Modifier</button></td>}
          </tr>;
        })}</tbody>
      </table></div>}
      <div className="pagination"><button className="button button-secondary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Précédent</button><span>{rows.length} affichés · {total} au total</span><button className="button button-secondary" disabled={(page + 1) * 20 >= total || loading} onClick={() => setPage(page + 1)}>Suivant</button></div>
    </Card>
  </div>;
}
