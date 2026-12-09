import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { m1Api } from '../../api/m1';
import { ApiError } from '../../api/client';
import { Button, Card } from '../../components/ui/Primitives';
import { homeFor, roleLabels } from '../../auth/access';
import { useSession } from '../../auth/session';
import { ErrorNotice, SuccessNotice } from '../common/states';

const emptyForm = { nom: '', prenom: '', email: '', motDePasse: '', telephone: '' };

export function SessionPage() {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  // Page demandée avant la connexion (posée par RequireAuth)
  const from = (location.state as { from?: string } | null)?.from;

  const [mode, setMode] = useState<'login' | 'register'>(new URLSearchParams(location.search).has('inscription') ? 'register' : 'login');
  const [form, setForm] = useState({ ...emptyForm });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm({ ...form, [key]: value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(undefined); setSuccess('');
    try {
      if (mode === 'register') {
        await m1Api.register({ ...form, telephone: form.telephone || undefined });
        setSuccess('Compte créé. Connexion en cours…');
      }
      const role = await session.login(form.email, form.motDePasse);
      setForm({ ...emptyForm });
      navigate(from && from !== '/connexion' ? from : homeFor(role), { replace: true });
    } catch (err) {
      // 401/403 à la connexion : message clair, sans détail technique
      if (mode === 'login' && err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 400)) setError(new Error('Email ou mot de passe incorrect.'));
      else setError(err);
    } finally { setBusy(false); }
  }

  function logout() {
    session.clear();
    navigate('/connexion', { replace: true });
  }

  if (session.token) {
    return <div className="auth-wrap page-enter">
      <Card className="auth-card">
        <div className="session-user">
          <span className="session-avatar">{(session.name || roleLabels[session.role ?? 'AGRICULTEUR']).slice(0, 1)}</span>
          <div><strong>{session.name || 'Session active'}</strong><span>{session.role ? roleLabels[session.role] : ''}</span></div>
        </div>
        <div className="auth-actions">
          <Button type="button" onClick={() => navigate(homeFor(session.role))}>Accéder à mon espace</Button>
          <Button variant="secondary" type="button" onClick={logout}>Se déconnecter</Button>
        </div>
      </Card>
    </div>;
  }

  return <div className="auth-wrap page-enter">
    <Card className="auth-card">
      <h2>{mode === 'login' ? 'Accéder à mon espace' : 'Créer un compte adhérent'}</h2>
      {error ? <ErrorNotice error={error} title={mode === 'login' ? 'Connexion impossible' : 'Inscription impossible'} /> : null}
      {success ? <SuccessNotice>{success}</SuccessNotice> : null}
      <form className="auth-form" onSubmit={submit}>
        {mode === 'register' && <div className="form-grid">
          <label className="field"><span>Nom</span><input required className="field-input" autoComplete="family-name" value={form.nom} onChange={e => set('nom', e.target.value)} /></label>
          <label className="field"><span>Prénom</span><input required className="field-input" autoComplete="given-name" value={form.prenom} onChange={e => set('prenom', e.target.value)} /></label>
          <label className="field field-wide"><span>Téléphone</span><input className="field-input" autoComplete="tel" value={form.telephone} onChange={e => set('telephone', e.target.value)} /></label>
        </div>}
        <label className="field"><span>Email</span><input required type="email" autoComplete="username" className="field-input" value={form.email} onChange={e => set('email', e.target.value)} /></label>
        <label className="field"><span>Mot de passe</span>
          <span className="password-wrap">
            <input required type={showPassword ? 'text' : 'password'} minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="field-input" value={form.motDePasse} onChange={e => set('motDePasse', e.target.value)} />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Masquer' : 'Afficher'}</button>
          </span>
          {mode === 'register' && <small className="field-hint">8 caractères minimum</small>}
        </label>
        <Button disabled={busy}>{busy ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</Button>
      </form>
      <p className="auth-switch">{mode === 'login' ? 'Pas encore adhérent ?' : 'Déjà inscrit ?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(undefined); setSuccess(''); }}>{mode === 'login' ? 'Créer un compte' : 'Se connecter'}</button></p>
    </Card>
  </div>;
}
