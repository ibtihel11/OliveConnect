import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { m3Api } from '../../api/m3';
import type { ResourceKind } from '../../api/endpoints';
import type { Affectation, CalendrierRessource, ImportRapport, Materiel, ResourceRecord, RessourceType } from '../../api/types';
import { useSession } from '../../auth/session';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice, SuccessNotice } from '../common/states';
import { SelectOrText, useTourneeOptions, type Option } from '../common/pickers';

const labels: Record<string, string> = { disponibilites: 'Disponibilités', affectations: 'Affectations', calendrier: 'Calendrier', stocks: 'Stocks bas', import: 'Import de ressources' };
const typeLabels: Record<RessourceType, string> = { OUVRIER: 'Ouvrier', TRACTEUR: 'Tracteur', BENNE: 'Benne', MATERIEL: 'Matériel' };
const typeToKind: Record<RessourceType, ResourceKind> = { OUVRIER: 'ouvriers', TRACTEUR: 'tracteurs', BENNE: 'bennes', MATERIEL: 'materiels' };
const ALL_ROLES = ['AGRICULTEUR', 'RESPONSABLE_COLLECTE', 'CHEF_EQUIPE', 'RESPONSABLE_LOGISTIQUE', 'RESPONSABLE_PRESSOIR', 'ADMINISTRATEUR'] as const;

const localInput = (offsetMs = 0) => new Date(Date.now() + offsetMs - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const toIso = (v: string) => new Date(v).toISOString();
const fmt = (v: string) => new Date(v).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const detailOf = (r: ResourceRecord) => ('immatriculation' in r ? r.immatriculation : 'type' in r ? r.type : 'specialite' in r ? r.specialite : '—');

/** Ressources proposées en liste : le logisticien lit la collection, le responsable de collecte lit les ressources libres sur la période. */
function useResourceOptions(type: RessourceType, role: string | null, debut: string, fin: string) {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let alive = true;
    const kind = typeToKind[type];
    const label = (r: ResourceRecord) => `${r.nom} · ${detailOf(r)}`;
    let request: Promise<{ content: ResourceRecord[] }> | null = null;
    if (role === 'RESPONSABLE_LOGISTIQUE') request = m3Api.list(kind, 0, 100);
    else if (role === 'RESPONSABLE_COLLECTE' && debut && fin && new Date(debut) < new Date(fin)) request = m3Api.available(kind, toIso(debut), toIso(fin), 0, 100);
    if (!request) { setOptions([]); return; }
    setLoading(true);
    request
      .then(page => { if (alive) setOptions(page.content.map(r => ({ id: r.id, label: label(r) }))); })
      .catch(() => { if (alive) setOptions([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [type, role, debut, fin]);
  return { options, loading };
}

export function OperationsPage() {
  const { section = 'disponibilites' } = useParams();
  const { role, token } = useSession();
  const logistic = role === 'RESPONSABLE_LOGISTIQUE';
  const logisticsOrCollection = logistic || role === 'RESPONSABLE_COLLECTE';
  const logisticOnly = ['stocks', 'import'].includes(section);
  const sectionAllowed = section === 'calendrier' ? Boolean(token) : (logisticOnly ? logistic : logisticsOrCollection);

  const [error, setError] = useState<unknown>();
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  // disponibilités
  const [kind, setKind] = useState<ResourceKind>('ouvriers');
  const [start, setStart] = useState(() => localInput());
  const [end, setEnd] = useState(() => localInput(86400000));
  const [rows, setRows] = useState<ResourceRecord[]>([]);
  const [availablePage, setAvailablePage] = useState(0);
  const [availableTotal, setAvailableTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  // stocks
  const [materials, setMaterials] = useState<Materiel[]>([]);
  // affectations
  const [assignments, setAssignments] = useState<Affectation[]>([]);
  const [assignPage, setAssignPage] = useState(0);
  const [assignTotal, setAssignTotal] = useState(0);
  const [assignment, setAssignment] = useState({ ressourceId: '', ressourceType: 'OUVRIER' as RessourceType, tourneeId: '', dateDebut: localInput(), dateFin: localInput(7200000) });
  // calendrier
  const [calKind, setCalKind] = useState<RessourceType>('OUVRIER');
  const [calStart, setCalStart] = useState('');
  const [calEnd, setCalEnd] = useState('');
  const [resourceId, setResourceId] = useState('');
  const [calendar, setCalendar] = useState<CalendrierRessource>();
  // import
  const [file, setFile] = useState<File>();
  const [report, setReport] = useState<ImportRapport>();

  const tournees = useTourneeOptions(section === 'affectations' && Boolean(token));
  const assignResources = useResourceOptions(assignment.ressourceType, role, assignment.dateDebut, assignment.dateFin);
  const calResources = useResourceOptions(calKind, logistic ? role : null, '', '');

  const refreshAssignments = useCallback(async (page: number) => {
    const result = await m3Api.assignments(page, 20);
    setAssignments(result.content); setAssignTotal(result.totalElements);
  }, []);

  useEffect(() => {
    setError(undefined); setSuccess(''); setSearched(false); setRows([]); setCalendar(undefined); setReport(undefined);
    let active = true;
    if (section === 'stocks' && token && logistic) {
      setListLoading(true);
      m3Api.lowStock().then(d => { if (active) setMaterials(d); }).catch(e => { if (active) setError(e); }).finally(() => { if (active) setListLoading(false); });
    } else if (section === 'affectations' && token && logisticsOrCollection) {
      setListLoading(true);
      refreshAssignments(assignPage).catch(e => { if (active) setError(e); }).finally(() => { if (active) setListLoading(false); });
    }
    return () => { active = false; };
  }, [section, token, logistic, logisticsOrCollection, assignPage, refreshAssignments]);

  async function fetchAvailable(page: number) {
    if (new Date(start) >= new Date(end)) { setError(new Error('La date de début doit précéder la date de fin.')); return; }
    setBusy(true); setError(undefined); setSuccess('');
    try {
      const result = await m3Api.available(kind, toIso(start), toIso(end), page, 20);
      setRows(result.content); setAvailableTotal(result.totalElements); setAvailablePage(page); setSearched(true);
    } catch (e) { setError(e); } finally { setBusy(false); }
  }

  async function submitAssignment(e: FormEvent) {
    e.preventDefault();
    if (new Date(assignment.dateDebut) >= new Date(assignment.dateFin)) { setError(new Error('La date de début doit précéder la date de fin.')); return; }
    setBusy(true); setError(undefined); setSuccess('');
    try {
      await m3Api.createAssignment({ ...assignment, dateDebut: toIso(assignment.dateDebut), dateFin: toIso(assignment.dateFin), statut: 'PLANIFIEE' });
      await refreshAssignments(0); setAssignPage(0);
      setSuccess('Affectation créée : la ressource est réservée sur ce créneau.');
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  async function removeAssignment(item: Affectation) {
    if (!window.confirm('Supprimer cette affectation ?')) return;
    setError(undefined); setSuccess('');
    try { await m3Api.removeAssignment(item.id); await refreshAssignments(assignPage); setSuccess('Affectation supprimée.'); } catch (err) { setError(err); }
  }

  async function searchCalendar(e: FormEvent) {
    e.preventDefault();
    if (Boolean(calStart) !== Boolean(calEnd)) { setError(new Error('Renseignez les deux dates de la période, ou laissez les deux vides.')); return; }
    if (calStart && calEnd && new Date(calStart) >= new Date(calEnd)) { setError(new Error('La date de début doit précéder la date de fin.')); return; }
    setBusy(true); setError(undefined);
    try { setCalendar(await m3Api.calendar(resourceId, calStart ? toIso(calStart) : undefined, calEnd ? toIso(calEnd) : undefined)); }
    catch (err) { setError(err); setCalendar(undefined); } finally { setBusy(false); }
  }

  async function importFile(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setError(undefined); setReport(undefined);
    try { setReport(await m3Api.import(file)); } catch (err) { setError(err); } finally { setBusy(false); }
  }

  if (!sectionAllowed) return <PermissionNotice roles={section === 'calendrier' ? ALL_ROLES : logisticOnly ? ['RESPONSABLE_LOGISTIQUE'] : ['RESPONSABLE_LOGISTIQUE', 'RESPONSABLE_COLLECTE']} />;

  return <div className="page-enter">
    <PageTitle title={labels[section] ?? 'Opérations'} />
    {error ? <ErrorNotice error={error} /> : null}
    {success ? <SuccessNotice>{success}</SuccessNotice> : null}

    {section === 'disponibilites' && <>
      <Card>
        <form className="filter-form" onSubmit={e => { e.preventDefault(); void fetchAvailable(0); }}>
          <label className="field"><span>Type de ressource</span><select className="field-input" value={kind} onChange={e => setKind(e.target.value as ResourceKind)}><option value="ouvriers">Ouvriers</option><option value="tracteurs">Tracteurs</option><option value="bennes">Bennes</option><option value="materiels">Matériels</option></select></label>
          <label className="field"><span>Début</span><input required type="datetime-local" className="field-input" value={start} onChange={e => setStart(e.target.value)} /></label>
          <label className="field"><span>Fin</span><input required type="datetime-local" className="field-input" value={end} onChange={e => setEnd(e.target.value)} /></label>
          <Button disabled={busy}>{busy ? 'Recherche…' : 'Rechercher'}</Button>
        </form>
      </Card>
      <Card className="table-card">
        <div className="card-heading"><h2>Ressources disponibles</h2><span className="badge badge-neutral">{availableTotal} résultat{availableTotal === 1 ? '' : 's'}</span></div>
        {busy ? <Loading /> : rows.length === 0 ? <Empty>{searched ? 'Aucune ressource libre sur cette période.' : 'Indiquez une période puis lancez la recherche.'}</Empty> : <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Nom</th><th>Détail</th><th>Disponibilité</th><th>Identifiant</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.id}><td><strong>{r.nom}</strong></td><td>{detailOf(r)}</td><td><Badge tone="positive">Disponible</Badge></td><td><code>{r.id}</code></td></tr>)}</tbody>
        </table></div>}
        {availableTotal > 20 && <div className="pagination"><button className="button button-secondary" disabled={availablePage === 0 || busy} onClick={() => void fetchAvailable(availablePage - 1)}>Précédent</button><span>Page {availablePage + 1} sur {Math.ceil(availableTotal / 20)}</span><button className="button button-secondary" disabled={(availablePage + 1) * 20 >= availableTotal || busy} onClick={() => void fetchAvailable(availablePage + 1)}>Suivant</button></div>}
      </Card>
    </>}

    {section === 'affectations' && <>
      <Card>
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RÉSERVATION</span><h2>Nouvelle affectation</h2></div></div>
        <form className="form-grid" onSubmit={submitAssignment}>
          <label className="field"><span>Type de ressource</span><select className="field-input" value={assignment.ressourceType} onChange={e => setAssignment({ ...assignment, ressourceType: e.target.value as RessourceType, ressourceId: '' })}>{(Object.keys(typeLabels) as RessourceType[]).map(t => <option key={t} value={t}>{typeLabels[t]}</option>)}</select></label>
          <SelectOrText label="Ressource" value={assignment.ressourceId} onChange={v => setAssignment({ ...assignment, ressourceId: v })} options={assignResources.options} loading={assignResources.loading} hint="Identifiant de la ressource" />
          <SelectOrText label="Tournée" value={assignment.tourneeId} onChange={v => setAssignment({ ...assignment, tourneeId: v })} options={tournees.options} loading={tournees.loading} hint="Identifiant de la tournée" />
          <span />
          <label className="field"><span>Début</span><input required type="datetime-local" className="field-input" value={assignment.dateDebut} onChange={e => setAssignment({ ...assignment, dateDebut: e.target.value })} /></label>
          <label className="field"><span>Fin</span><input required type="datetime-local" className="field-input" value={assignment.dateFin} onChange={e => setAssignment({ ...assignment, dateFin: e.target.value })} /></label>
          <div className="form-actions"><Button disabled={busy || !assignment.ressourceId || !assignment.tourneeId}>{busy ? 'Création…' : 'Créer l’affectation'}</Button></div>
        </form>
      </Card>
      <Card className="table-card">
        <div className="card-heading"><h2>Affectations enregistrées</h2><span className="badge badge-neutral">{assignTotal} au total</span></div>
        {listLoading ? <Loading /> : assignments.length === 0 ? <Empty>Aucune affectation enregistrée.</Empty> : <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Ressource</th><th>Type</th><th>Tournée</th><th>Période</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody>{assignments.map(a => <tr key={a.id}><td><code>{a.ressourceId}</code></td><td>{typeLabels[a.ressourceType] ?? a.ressourceType}</td><td><code>{a.tourneeId}</code></td><td>{fmt(a.dateDebut)} → {fmt(a.dateFin)}</td><td><Badge tone={a.statut === 'ANNULEE' ? 'negative' : a.statut === 'TERMINEE' ? 'positive' : 'warning'}>{a.statut}</Badge></td><td className="row-actions">{logistic ? <button className="danger-link" onClick={() => void removeAssignment(a)}>Supprimer</button> : '—'}</td></tr>)}</tbody>
        </table></div>}
        {assignTotal > 20 && <div className="pagination"><button className="button button-secondary" disabled={assignPage === 0 || listLoading} onClick={() => setAssignPage(assignPage - 1)}>Précédent</button><span>Page {assignPage + 1} sur {Math.ceil(assignTotal / 20)}</span><button className="button button-secondary" disabled={(assignPage + 1) * 20 >= assignTotal || listLoading} onClick={() => setAssignPage(assignPage + 1)}>Suivant</button></div>}
      </Card>
    </>}

    {section === 'calendrier' && <>
      <Card>
        <form className="filter-form filter-form-calendar" onSubmit={searchCalendar}>
          {logistic && <label className="field"><span>Type</span><select className="field-input" value={calKind} onChange={e => { setCalKind(e.target.value as RessourceType); setResourceId(''); }}>{(Object.keys(typeLabels) as RessourceType[]).map(t => <option key={t} value={t}>{typeLabels[t]}</option>)}</select></label>}
          <SelectOrText label="Ressource" value={resourceId} onChange={setResourceId} options={calResources.options} loading={calResources.loading} hint="Identifiant de la ressource" />
          <label className="field"><span>Début (facultatif)</span><input type="datetime-local" className="field-input" value={calStart} onChange={e => setCalStart(e.target.value)} /></label>
          <label className="field"><span>Fin (facultatif)</span><input type="datetime-local" className="field-input" value={calEnd} onChange={e => setCalEnd(e.target.value)} /></label>
          <Button disabled={busy || !resourceId}>{busy ? 'Lecture…' : 'Consulter'}</Button>
        </form>
      </Card>
      {calendar && <Card className="calendar-result">
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">{calendar.typeRessource}</span><h2>{calendar.nom}</h2></div><Badge tone={calendar.disponibilite ? 'positive' : 'negative'}>{calendar.disponibilite ? 'Disponible' : 'Indisponible'}</Badge></div>
        {calendar.affectations.length === 0 ? <Empty>Aucune affectation sur cette période.</Empty> : calendar.affectations.map(a => <div className="calendar-event" key={a.id}><span /><div><strong>{a.statut}</strong><small>{fmt(a.dateDebut)} → {fmt(a.dateFin)}</small></div></div>)}
      </Card>}
    </>}

    {section === 'stocks' && <Card className="table-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">SEUIL ATTEINT OU DÉPASSÉ</span><h2>Matériels à réapprovisionner</h2></div></div>
      {listLoading ? <Loading /> : materials.length === 0 ? <Empty>Aucun matériel sous son seuil minimum.</Empty> : <div className="table-wrap"><table className="data-table">
        <thead><tr><th>Matériel</th><th>Type</th><th>Stock</th><th>Seuil minimum</th></tr></thead>
        <tbody>{materials.map(m => <tr key={m.id}><td><strong>{m.nom}</strong></td><td>{m.type}</td><td><Badge tone="warning">{m.quantiteStock}</Badge></td><td>{m.seuilMinimum}</td></tr>)}</tbody>
      </table></div>}
    </Card>}

    {section === 'import' && <>
      <Card>
        <h2>Importer des ressources (JSON ou CSV)</h2>
        <form onSubmit={importFile} className="upload-form">
          <label className="field"><span>Fichier JSON ou CSV</span><input required type="file" accept=".json,.csv,application/json,text/csv" onChange={e => setFile(e.target.files?.[0])} /></label>
          <Button disabled={busy || !file}>{busy ? 'Import en cours…' : 'Envoyer le fichier'}</Button>
        </form>
      </Card>
      {report && <Card className="calendar-result">
        <span className="eyebrow eyebrow-dark">RAPPORT D’IMPORT</span>
        <div className="metric-grid"><div><strong>{report.totalLignes}</strong><span>Lignes lues</span></div><div><strong>{report.nombreImportes}</strong><span>Importées</span></div><div><strong>{report.nombreRejetes}</strong><span>Rejetées</span></div></div>
        {report.erreurs.length > 0 && <div className="table-wrap"><table className="data-table"><thead><tr><th>Ligne</th><th>Motif</th></tr></thead><tbody>{report.erreurs.map((er, i) => <tr key={`${er.ligne}-${i}`}><td>{er.ligne}</td><td>{er.motif}</td></tr>)}</tbody></table></div>}
      </Card>}
    </>}
  </div>;
}
