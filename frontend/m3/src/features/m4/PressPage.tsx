import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { m3Api } from '../../api/m3';
import { m4Api } from '../../api/m4';
import type { Pressoir, QualiteReception, Reception } from '../../api/types';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';
import { SelectOrText, useTourneeOptions, type Option } from '../common/pickers';

const qualities: QualiteReception[] = ['EXCELLENTE', 'BONNE', 'MOYENNE', 'MAUVAISE'];
const qualityTone: Record<QualiteReception, string> = { EXCELLENTE: 'badge-positive', BONNE: 'badge-positive', MOYENNE: 'badge-warning', MAUVAISE: 'badge-negative' };
const emptyReception = { tourneeId: '', benneId: '', poids: '', qualite: 'BONNE' as QualiteReception };

export function PressPage() {
  const { role, token } = useSession();
  const isPress = role === 'RESPONSABLE_PRESSOIR';
  const [press, setPress] = useState<Pressoir>();
  const [receptions, setReceptions] = useState<Reception[]>([]);
  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pressForm, setPressForm] = useState({ nom: '', adresse: '', capaciteTraitement: '' });
  const [receptionForm, setReceptionForm] = useState({ ...emptyReception });
  const [benneOptions, setBenneOptions] = useState<Option[]>([]);
  const tournees = useTourneeOptions(isPress && Boolean(token));

  useEffect(() => {
    if (!token) return;
    let alive = true;
    setLoading(true);
    Promise.allSettled([isPress ? m4Api.presses() : Promise.resolve(null), m4Api.receptions(0, 50)]).then(([p, r]) => {
      if (!alive) return;
      if (p.status === 'fulfilled' && p.value) {
        const found = p.value.content[0];
        setPress(found);
        if (found) setPressForm({ nom: found.nom, adresse: found.adresse, capaciteTraitement: String(found.capaciteTraitement) });
      } else if (p.status === 'rejected') setError(p.reason);
      if (r.status === 'fulfilled') setReceptions(r.value.content); else setError(r.reason);
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [token, isPress]);

  // Bennes : liste si le serveur l'autorise, sinon proposées d'après les réceptions déjà enregistrées
  useEffect(() => {
    if (!isPress) return;
    let alive = true;
    m3Api.list('bennes', 0, 100)
      .then(page => { if (alive) setBenneOptions(page.content.map(b => ({ id: b.id, label: `${b.nom} · ${'immatriculation' in b ? b.immatriculation : b.id}` }))); })
      .catch(() => { if (alive) setBenneOptions([]); });
    return () => { alive = false; };
  }, [isPress]);
  const knownBennes = useMemo(() => benneOptions.length ? benneOptions : Array.from(new Set(receptions.map(r => r.benneId))).map(id => ({ id, label: `Benne ${id}` })), [benneOptions, receptions]);

  async function savePress(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(undefined); setSuccess('');
    try {
      const result = await m4Api.savePress({ nom: pressForm.nom, adresse: pressForm.adresse, capaciteTraitement: Number(pressForm.capaciteTraitement) });
      setPress(result); setSuccess('Les informations du pressoir ont été enregistrées.');
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  async function saveReception(e: FormEvent) {
    e.preventDefault(); setError(undefined); setSuccess('');
    if (!press) { setError(new Error('Enregistrez d’abord les informations de votre pressoir.')); return; }
    const poids = Number(receptionForm.poids);
    if (!(poids > 0)) { setError(new Error('Le poids reçu doit être strictement positif.')); return; }
    setBusy(true);
    try {
      await m4Api.addReception({ tourneeId: receptionForm.tourneeId, benneId: receptionForm.benneId, pressoirId: press.id, poids, qualite: receptionForm.qualite });
      setReceptions((await m4Api.receptions(0, 50)).content);
      setReceptionForm({ ...emptyReception });
      setSuccess('La réception a été enregistrée.');
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  if (!token) return <PermissionNotice roles={['RESPONSABLE_PRESSOIR']} />;
  const total = receptions.reduce((s, r) => s + r.poids, 0);

  return <div className="page-enter">
    <PageTitle title="Pressoir & réceptions" />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    <Card>
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">MON PRESSOIR</span><h2>{press?.nom ?? (loading ? 'Chargement…' : 'Pressoir')}</h2></div>{press && <span className="badge badge-neutral">Capacité {press.capaciteTraitement}</span>}</div>
      {loading ? <Loading /> : isPress ? <form className="form-grid" onSubmit={savePress}>
        <label className="field"><span>Nom</span><input className="field-input" required value={pressForm.nom} onChange={e => setPressForm({ ...pressForm, nom: e.target.value })} /></label>
        <label className="field"><span>Adresse</span><input className="field-input" required value={pressForm.adresse} onChange={e => setPressForm({ ...pressForm, adresse: e.target.value })} /></label>
        <label className="field"><span>Capacité de traitement</span><input type="number" min="1" step="any" required className="field-input" value={pressForm.capaciteTraitement} onChange={e => setPressForm({ ...pressForm, capaciteTraitement: e.target.value })} /></label>
        <div className="form-actions"><Button disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le pressoir'}</Button></div>
      </form> : null}
    </Card>

    {isPress && <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">NOUVELLE PESÉE</span><h2>Enregistrer une réception</h2></div></div>
      {!press && !loading && <p className="subtle-note">Renseignez d’abord votre pressoir ci-dessus.</p>}
      <form className="form-grid" onSubmit={saveReception}>
        <SelectOrText label="Tournée" value={receptionForm.tourneeId} onChange={v => setReceptionForm({ ...receptionForm, tourneeId: v })} options={tournees.options} loading={tournees.loading} hint="Identifiant de la tournée" />
        <SelectOrText label="Benne" value={receptionForm.benneId} onChange={v => setReceptionForm({ ...receptionForm, benneId: v })} options={knownBennes} hint="Identifiant de la benne" />
        <label className="field"><span>Poids reçu (kg)</span><input type="number" min="0.01" step="0.01" required className="field-input" value={receptionForm.poids} onChange={e => setReceptionForm({ ...receptionForm, poids: e.target.value })} /></label>
        <label className="field"><span>Qualité</span><select className="field-input" value={receptionForm.qualite} onChange={e => setReceptionForm({ ...receptionForm, qualite: e.target.value as QualiteReception })}>{qualities.map(q => <option key={q}>{q}</option>)}</select></label>
        <div className="form-actions"><Button disabled={busy || !press}>{busy ? 'Enregistrement…' : 'Enregistrer la réception'}</Button></div>
      </form>
    </Card>}

    <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">HISTORIQUE</span><h2>Réceptions récentes</h2></div><span className="badge badge-neutral">{receptions.length} · {new Intl.NumberFormat('fr-FR').format(total)} kg</span></div>
      {loading ? <Loading /> : receptions.length === 0 ? <Empty>Aucune réception enregistrée.</Empty> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Date</th><th>Tournée</th><th>Benne</th><th>Poids (kg)</th><th>Qualité</th></tr></thead>
        <tbody>{receptions.map(r => <tr key={r.id}><td>{new Date(r.dateReception).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td><td><code>{r.tourneeId}</code></td><td><code>{r.benneId}</code></td><td>{r.poids}</td><td><span className={`badge ${qualityTone[r.qualite] ?? 'badge-neutral'}`}>{r.qualite}</span></td></tr>)}</tbody>
      </table></div>}
    </Card>
  </div>;
}
