import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice } from '../common/states';

type ImportRecord = {
  id: string; date: string; type: string; fileName?: string; status: string;
  total: number; imported: number; rejected: number; errors?: { ligne: number; motif: string }[];
};

export function ImportsHistoryPage() {
  const { role, token } = useSession();
  const [records, setRecords] = useState<ImportRecord[]>([]);
  const [selected, setSelected] = useState<ImportRecord>();
  const [failedOnly, setFailedOnly] = useState(false);
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const allowed = role === 'ADMINISTRATEUR';
  const load = useCallback(async () => {
    if (!token || !allowed) return;
    setLoading(true); setError(undefined);
    try { setRecords(await apiRequest<ImportRecord[]>(endpoints.importsHistory)); }
    catch (e) { setError(e); }
    finally { setLoading(false); }
  }, [token, allowed]);
  useEffect(() => { void load(); }, [load]);
  const visible = useMemo(() => failedOnly ? records.filter(x => x.status === 'ECHOUE' || x.status === 'PARTIEL') : records, [records, failedOnly]);

  async function showDetails(record: ImportRecord) {
    setSelected(undefined); setDetailLoading(true); setError(undefined);
    try { setSelected(await apiRequest<ImportRecord>(`${endpoints.importsHistory}/${encodeURIComponent(record.id)}`)); }
    catch (e) { setError(e); }
    finally { setDetailLoading(false); }
  }

  if (!token || !allowed) return <PermissionNotice roles={['ADMINISTRATEUR']} />;
  return <div className="page-enter">
    <PageTitle kicker="ADMINISTRATION · SUPERVISION" title="Historique des imports" description="Consultez les rapports des imports effectués." action={<Button onClick={() => void load()}>Actualiser</Button>} />
    <nav className="contract-chips"><Link to="/supervision/serveur">Serveur</Link><Link to="/supervision/imports">Imports</Link></nav>
    {Boolean(error) && <ErrorNotice error={error} />}
    <p><label><input type="checkbox" checked={failedOnly} onChange={e => setFailedOnly(e.target.checked)} /> Afficher les imports échoués ou partiels</label></p>
    {loading ? <Loading /> : visible.length === 0 ? <Empty>{records.length === 0 ? 'Aucun import enregistré.' : 'Aucun import échoué ou partiel.'}</Empty> :
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Date et heure</th><th>Type</th><th>Fichier</th><th>Statut</th><th>Lignes traitées</th><th>Rejetées</th><th>Rapport</th></tr></thead>
        <tbody>{visible.map(record => <tr key={record.id}><td>{new Date(record.date).toLocaleString()}</td><td>{record.type}</td><td>{record.fileName || 'Non enregistré pour cet import'}</td><td>{record.status}</td><td>{record.imported}/{record.total}</td><td>{record.rejected}</td><td><Button type="button" variant="secondary" onClick={() => void showDetails(record)}>Consulter</Button></td></tr>)}</tbody>
      </table></div>}
    {detailLoading && <Loading />}
    {selected && <Card className="table-card"><div className="card-heading"><h2>Rapport d’import · {selected.type}</h2><Button type="button" variant="secondary" onClick={() => setSelected(undefined)}>Fermer</Button></div>
      <p>{selected.fileName || 'Nom de fichier non conservé pour cet import historique'} · {new Date(selected.date).toLocaleString()}</p>
      <p>Statut : {selected.status} · {selected.imported} importées sur {selected.total} · {selected.rejected} rejetées</p>
      {selected.errors?.length ? <ul>{selected.errors.map((item, i) => <li key={`${item.ligne}-${i}`}>{item.ligne === 0 ? 'Fichier' : `Ligne ${item.ligne}`} : {item.motif}</li>)}</ul> : <p>Aucun message d’erreur.</p>}
    </Card>}
  </div>;
}
