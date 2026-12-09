import { useEffect, useState, type FormEvent } from 'react';
import { m1Api } from '../../api/m1';
import type { ProfilUpdateInput, Utilisateur } from '../../api/types';
import { roleLabels } from '../../auth/access';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice, Loading, PageTitle, SuccessNotice } from '../common/states';

/** Mon profil (tous les rôles connectés) : informations personnelles et changement de mot de passe. */
export function ProfilePage() {
  const { updateName } = useSession();
  const [user, setUser] = useState<Utilisateur>();
  const [form, setForm] = useState({ nom: '', prenom: '', telephone: '' });
  const [pwd, setPwd] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'info' | 'pwd' | ''>('');
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');

  useEffect(() => {
    m1Api.me()
      .then(u => { setUser(u); setForm({ nom: u.nom, prenom: u.prenom, telephone: u.telephone ?? '' }); })
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  async function save(kind: 'info' | 'pwd', e: FormEvent) {
    e.preventDefault();
    setError(undefined); setSuccess('');
    const payload: ProfilUpdateInput = { nom: form.nom.trim(), prenom: form.prenom.trim(), telephone: form.telephone.trim() || undefined };
    if (kind === 'pwd') {
      if (pwd.nouveau.length < 8) { setError(new Error('Le nouveau mot de passe doit contenir au moins 8 caractères.')); return; }
      if (pwd.nouveau !== pwd.confirmation) { setError(new Error('La confirmation ne correspond pas au nouveau mot de passe.')); return; }
      if (pwd.nouveau === pwd.ancien) { setError(new Error('Le nouveau mot de passe doit être différent de l’ancien.')); return; }
      payload.ancienMotDePasse = pwd.ancien;
      payload.nouveauMotDePasse = pwd.nouveau;
    }
    setBusy(kind);
    try {
      const updated = await m1Api.updateMe(payload);
      setUser(updated);
      updateName([updated.prenom, updated.nom].filter(Boolean).join(' '));
      if (kind === 'pwd') { setPwd({ ancien: '', nouveau: '', confirmation: '' }); setSuccess('Mot de passe modifié.'); }
      else setSuccess('Profil mis à jour.');
    } catch (err) { setError(err); } finally { setBusy(''); }
  }

  if (loading) return <Loading />;
  return <div className="page-enter">
    <PageTitle title="Mon profil" />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}
    <div className="profile-grid">
      <Card className="form-card">
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">INFORMATIONS</span><h2>Mes coordonnées</h2></div>{user && <span className="badge badge-neutral">{roleLabels[user.role]}</span>}</div>
        <form className="form-grid" onSubmit={e => save('info', e)}>
          <label className="field"><span>Nom</span><input required className="field-input" autoComplete="family-name" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} /></label>
          <label className="field"><span>Prénom</span><input required className="field-input" autoComplete="given-name" value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} /></label>
          <label className="field field-wide"><span>Email (non modifiable)</span><input className="field-input" value={user?.email ?? ''} readOnly disabled /></label>
          <label className="field field-wide"><span>Téléphone</span><input className="field-input" autoComplete="tel" value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} /></label>
          <div className="form-actions"><Button disabled={busy !== ''}>{busy === 'info' ? 'Enregistrement…' : 'Enregistrer'}</Button></div>
        </form>
      </Card>
      <Card className="form-card">
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SÉCURITÉ</span><h2>Changer de mot de passe</h2></div></div>
        <form className="form-grid" onSubmit={e => save('pwd', e)}>
          <label className="field field-wide"><span>Mot de passe actuel</span><input required type="password" autoComplete="current-password" className="field-input" value={pwd.ancien} onChange={e => setPwd({ ...pwd, ancien: e.target.value })} /></label>
          <label className="field field-wide"><span>Nouveau mot de passe</span><input required type="password" minLength={8} autoComplete="new-password" className="field-input" value={pwd.nouveau} onChange={e => setPwd({ ...pwd, nouveau: e.target.value })} /><small className="field-hint">8 caractères minimum</small></label>
          <label className="field field-wide"><span>Confirmer le nouveau mot de passe</span><input required type="password" minLength={8} autoComplete="new-password" className="field-input" value={pwd.confirmation} onChange={e => setPwd({ ...pwd, confirmation: e.target.value })} /></label>
          <div className="form-actions"><Button disabled={busy !== ''}>{busy === 'pwd' ? 'Modification…' : 'Modifier le mot de passe'}</Button></div>
        </form>
      </Card>
    </div>
  </div>;
}
