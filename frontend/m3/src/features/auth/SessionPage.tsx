import { useState, type FormEvent } from 'react';
import { Button, Card } from '../../components/ui/Primitives';
import { m1Api } from '../../api/m1';
import { useSession } from '../../auth/session';
import type { Role } from '../../api/types';
import { ErrorNotice, PageTitle, SuccessNotice } from '../common/states';

const roles: Role[] = ['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'RESPONSABLE_LOGISTIQUE', 'RESPONSABLE_PRESSOIR', 'ADMINISTRATEUR'];

export function SessionPage() {
  const session = useSession();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ nom: '', prenom: '', email: '', motDePasse: '', telephone: '' });
  const [raw, setRaw] = useState('');
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<Role>('AGRICULTEUR');
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const devEnabled = import.meta.env.VITE_ENABLE_DEV_TOKEN_LOGIN === 'true';
  const set = (key: keyof typeof form, value: string) => setForm({ ...form, [key]: value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(undefined); setSuccess('');
    try {
      if (mode === 'register') {
        await m1Api.register({ ...form, telephone: form.telephone || undefined });
        setSuccess('Compte agriculteur créé. Connexion en cours…');
      }
      await session.login(form.email, form.motDePasse);
      setForm({ nom: '', prenom: '', email: '', motDePasse: '', telephone: '' });
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  async function dev(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(undefined);
    try { await session.createDevToken(userId, role); } catch (err) { setError(err); } finally { setBusy(false); }
  }

  return <div className="page-enter">
    <PageTitle kicker="SESSION" title="Connexion sécurisée" description="Connectez-vous avec votre compte OliveConnect. Les comptes du personnel (responsables, chefs d’équipe, logistique, pressoir) sont créés par l’administrateur ; l’inscription ci-dessous crée un compte agriculteur." />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}
    {session.token ? <Card>
      <div className="session-active">
        <span>Session active</span>
        <strong>{session.role ?? 'Rôle non reconnu'}{session.subject ? ` · ${session.subject}` : ''}</strong>
        <Button variant="secondary" onClick={session.clear}>Se déconnecter</Button>
      </div>
    </Card> : <Card>
      <div className="card-heading"><div>
        <span className="eyebrow eyebrow-dark">{mode === 'login' ? 'CONNEXION' : 'NOUVEL AGRICULTEUR'}</span>
        <h2>{mode === 'login' ? 'Accéder à mon espace' : 'Créer mon compte agriculteur'}</h2>
      </div><Button variant="quiet" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(undefined); }}>{mode === 'login' ? 'Pas encore de compte ?' : 'J’ai déjà un compte'}</Button></div>
      <form className="form-grid" onSubmit={submit}>
        {mode === 'register' && <>
          <label className="field"><span>Nom</span><input required className="field-input" value={form.nom} onChange={e => set('nom', e.target.value)} /></label>
          <label className="field"><span>Prénom</span><input required className="field-input" value={form.prenom} onChange={e => set('prenom', e.target.value)} /></label>
          <label className="field"><span>Téléphone</span><input className="field-input" value={form.telephone} onChange={e => set('telephone', e.target.value)} /></label>
        </>}
        <label className="field"><span>Email</span><input required type="email" autoComplete="username" className="field-input" value={form.email} onChange={e => set('email', e.target.value)} /></label>
        <label className="field"><span>Mot de passe{mode === 'register' ? ' (8 caractères minimum)' : ''}</span><input required type="password" minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="field-input" value={form.motDePasse} onChange={e => set('motDePasse', e.target.value)} /></label>
        <div className="form-actions"><Button disabled={busy}>{busy ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</Button></div>
      </form>
    </Card>}

    <Card>
      <div className="eyebrow eyebrow-dark">AVANCÉ · JETON MANUEL</div>
      <p className="subtle-note">Si vous avez déjà un JWT, vous pouvez le coller ici. Le rôle décodé ne sert qu’à adapter les menus ; chaque appel reste validé par Spring Security.</p>
      <form className="form-grid" onSubmit={e => { e.preventDefault(); session.setToken(raw); setRaw(''); }}>
        <label className="field field-wide"><span>JWT Bearer</span><textarea className="field-input token-input" required value={raw} onChange={e => setRaw(e.target.value)} placeholder="eyJ…" /></label>
        <div className="form-actions"><Button variant="secondary">Enregistrer le jeton</Button></div>
      </form>
    </Card>

    {devEnabled && <Card className="dev-card">
      <span className="eyebrow eyebrow-dark">PROFIL DE DÉVELOPPEMENT ACTIVÉ</span>
      <h2>Demander un jeton au backend local</h2>
      <p className="subtle-note">Utilise l’endpoint `/api/dev/token`, disponible uniquement sous le profil Spring `dev`.</p>
      <form className="form-grid" onSubmit={dev}>
        <label className="field"><span>Identifiant utilisateur</span><input required className="field-input" value={userId} onChange={e => setUserId(e.target.value)} /></label>
        <label className="field"><span>Rôle</span><select className="field-input" value={role} onChange={e => setRole(e.target.value as Role)}>{roles.map(r => <option key={r}>{r}</option>)}</select></label>
        <div className="form-actions"><Button disabled={busy}>{busy ? 'Demande…' : 'Créer un jeton dev'}</Button></div>
      </form>
    </Card>}
  </div>;
}
