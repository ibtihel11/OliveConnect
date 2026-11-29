import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { m1Api } from '../../api/m1';
import type { Role, Utilisateur, Variete } from '../../api/types';
import { useSession } from '../../auth/session';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';

const ROLES: Role[] = ['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'RESPONSABLE_LOGISTIQUE', 'RESPONSABLE_PRESSOIR', 'ADMINISTRATEUR'];
const emptyForm = { nom: '', prenom: '', email: '', motDePasse: '', telephone: '', role: 'RESPONSABLE_COLLECTE' as Role, actif: true };

export function AdminPage() {
  const { role, token, subject } = useSession();
  const [rows, setRows] = useState<Utilisateur[]>([]);
  const [varietes, setVarietes] = useState<Variete[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<Role | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Utilisateur | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [variete, setVariete] = useState({ nom: '', description: '' });

  const load = useCallback(async () => {
    setLoading(true); setError(undefined);
    try {
      const [u, v] = await Promise.all([m1Api.users(page, filter || undefined), m1Api.varietes()]);
      setRows(u.content); setTotal(u.totalElements); setVarietes(v);
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [page, filter]);
  useEffect(() => { if (token && role === 'ADMINISTRATEUR') void load(); else setLoading(false); }, [load, token, role]);
  if (!token || role !== 'ADMINISTRATEUR') return <PermissionNotice roles={['ADMINISTRATEUR']} />;

  const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setFormOpen(true); setSuccess(''); };
  const openEdit = (u: Utilisateur) => { setEditing(u); setForm({ nom: u.nom, prenom: u.prenom, email: u.email, motDePasse: '', telephone: u.telephone ?? '', role: u.role, actif: u.actif }); setFormOpen(true); setSuccess(''); };

  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError(undefined); setSuccess('');
    try {
      if (editing) await m1Api.updateUser(editing.id, { nom: form.nom, prenom: form.prenom, telephone: form.telephone || undefined, role: form.role, actif: form.actif, motDePasse: form.motDePasse || undefined });
      else await m1Api.createUser({ nom: form.nom, prenom: form.prenom, email: form.email, motDePasse: form.motDePasse, telephone: form.telephone || undefined, role: form.role });
      setSuccess(editing ? 'Compte mis à jour.' : 'Compte créé.'); setFormOpen(false); await load();
    } catch (err) { setError(err); } finally { setSaving(false); }
  }
  async function remove(u: Utilisateur) {
    if (!window.confirm(`Supprimer le compte de ${u.prenom} ${u.nom} ?`)) return;
    setError(undefined); setSuccess('');
    try { await m1Api.deleteUser(u.id); setSuccess('Compte supprimé.'); await load(); } catch (err) { setError(err); }
  }
  async function addVariete(e: FormEvent) {
    e.preventDefault(); setError(undefined); setSuccess('');
    try { await m1Api.createVariete(variete.nom, variete.description); setVariete({ nom: '', description: '' }); setSuccess('Variété ajoutée.'); await load(); } catch (err) { setError(err); }
  }

  return <div className="page-enter">
    <PageTitle kicker="M1 · ADMINISTRATION" title="Comptes & variétés" description="Création des comptes du personnel, gestion des droits et référentiel des variétés d’olives." action={<Button onClick={openCreate}>Créer un compte</Button>} />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    {formOpen && <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">{editing ? 'MODIFICATION' : 'NOUVEAU COMPTE'}</span><h2>{editing ? `${editing.prenom} ${editing.nom}` : 'Créer un compte'}</h2></div><Button variant="quiet" type="button" onClick={() => setFormOpen(false)}>Fermer</Button></div>
      <form className="form-grid" onSubmit={submit}>
        <label className="field"><span>Nom</span><input required className="field-input" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} /></label>
        <label className="field"><span>Prénom</span><input required className="field-input" value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} /></label>
        <label className="field"><span>Email</span><input required disabled={Boolean(editing)} type="email" className="field-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label className="field"><span>Téléphone</span><input className="field-input" value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} /></label>
        <label className="field"><span>Mot de passe{editing ? ' (vide = inchangé)' : ' (8 caractères minimum)'}</span><input required={!editing} type="password" minLength={8} autoComplete="new-password" className="field-input" value={form.motDePasse} onChange={e => setForm({ ...form, motDePasse: e.target.value })} /></label>
        <label className="field"><span>Rôle</span><select className="field-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
        {editing && <label className="field field-check"><input type="checkbox" checked={form.actif} onChange={e => setForm({ ...form, actif: e.target.checked })} /><span>Compte actif</span></label>}
        <div className="form-actions"><Button disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button></div>
      </form>
    </Card>}

    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">UTILISATEURS</span><h2>{loading ? 'Lecture en cours' : `${total} compte${total === 1 ? '' : 's'}`}</h2></div>
        <label className="field compact-filter"><span>Filtrer par rôle</span><select className="field-input" value={filter} onChange={e => { setPage(0); setFilter(e.target.value as Role | ''); }}><option value="">Tous les rôles</option>{ROLES.map(r => <option key={r}>{r}</option>)}</select></label>
      </div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty /> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>État</th><th>Actions</th></tr></thead>
        <tbody>{rows.map(u => <tr key={u.id}><td><strong>{u.prenom} {u.nom}</strong></td><td>{u.email}</td><td>{u.role}</td><td>{u.actif ? <Badge tone="positive">ACTIF</Badge> : <Badge tone="negative">DÉSACTIVÉ</Badge>}</td>
          <td className="row-actions"><button onClick={() => openEdit(u)}>Modifier</button>{u.id !== subject && <button className="danger-link" onClick={() => void remove(u)}>Supprimer</button>}</td></tr>)}</tbody>
      </table></div>}
      <div className="pagination"><button className="button button-secondary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Précédent</button><span>{rows.length} affichés · {total} au total</span><button className="button button-secondary" disabled={(page + 1) * 20 >= total || loading} onClick={() => setPage(page + 1)}>Suivant</button></div>
    </Card>

    <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RÉFÉRENTIEL</span><h2>Variétés d’olives ({varietes.length})</h2></div></div>
      <p className="subtle-note">{varietes.length ? varietes.map(v => v.nom).join(' · ') : 'Aucune variété : ajoutez-en au moins une pour que les agriculteurs puissent créer des vergers.'}</p>
      <form className="form-grid" onSubmit={addVariete}>
        <label className="field"><span>Nom</span><input required className="field-input" value={variete.nom} onChange={e => setVariete({ ...variete, nom: e.target.value })} /></label>
        <label className="field"><span>Description</span><input className="field-input" value={variete.description} onChange={e => setVariete({ ...variete, description: e.target.value })} /></label>
        <div className="form-actions"><Button variant="secondary">Ajouter la variété</Button></div>
      </form>
    </Card>
  </div>;
}
