import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { ErrorNotice, Loading, PageTitle, PermissionNotice } from '../common/states';

type ServerStatus = { status: string; backend: string; mongodb: string; uptimeSeconds: number; version: string };

export function SupervisionPage() {
  const { role, token } = useSession();
  const [data, setData] = useState<ServerStatus>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(false);
  const allowed = role === 'ADMINISTRATEUR';
  const load = useCallback(async () => {
    if (!token || !allowed) return;
    setLoading(true);
    setError(undefined);
    try { setData(await apiRequest<ServerStatus>(endpoints.supervision)); }
    catch (e) { setError(e); }
    finally { setLoading(false); }
  }, [token, allowed]);
  useEffect(() => { void load(); }, [load]);

  if (!token || !allowed) return <PermissionNotice roles={['ADMINISTRATEUR']} />;
  return <div className="page-enter">
    <PageTitle kicker="ADMINISTRATION · SUPERVISION" title="État du serveur" description="État opérationnel du backend et de MongoDB." action={<Button onClick={() => void load()}>Actualiser</Button>} />
    <nav className="contract-chips"><Link to="/supervision/serveur">Serveur</Link><Link to="/supervision/imports">Imports</Link></nav>
    {Boolean(error) && <ErrorNotice error={error} />}
    {loading ? <Loading /> : data && <div className="metric-grid">
      <Card><strong>{data.status}</strong><span>État général</span></Card>
      <Card><strong>{data.backend}</strong><span>Backend</span></Card>
      <Card><strong>{data.mongodb}</strong><span>MongoDB</span></Card>
      <Card><strong>{data.uptimeSeconds} s</strong><span>Temps de fonctionnement</span></Card>
      <Card><strong>{data.version}</strong><span>Version applicative</span></Card>
    </div>}
  </div>;
}
