import { useEffect, useState } from 'react';
import { m2Api, type AlertItem } from '../../api/m2';
import { useSession } from '../../auth/session';
import { Button, Card } from '../../components/ui/Primitives';
import { Empty, ErrorNotice, Loading, PageTitle, PermissionNotice } from '../common/states';

export function NearbyAlertsPage() {
  const { role } = useSession();
  const [lat, setLat] = useState<number | ''>(34.74);
  const [lng, setLng] = useState<number | ''>(10.76);
  const [radius, setRadius] = useState<number | ''>(5);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState<string>();

  useEffect(() => { if (role === 'RESPONSABLE_COLLECTE') void search(); }, [role]);

  async function search() {
    if (lat === '' || lng === '' || radius === '' || !Number.isFinite(lat) || lat < -90 || lat > 90
      || !Number.isFinite(lng) || lng < -180 || lng > 180 || !Number.isFinite(radius) || radius <= 0 || radius > 500) {
      setError(new Error('Saisissez une latitude entre -90 et 90, une longitude entre -180 et 180 et un rayon entre 0 et 500 km.'));
      setAlerts([]); setSearched(true); return;
    }
    setLoading(true); setError(undefined); setSearched(true); setSelected(undefined);
    try { setAlerts(await m2Api.nearbyAlerts(lat, lng, radius)); }
    catch (e) { setAlerts([]); setError(e); }
    finally { setLoading(false); }
  }

  function locate() {
    if (!navigator.geolocation) { setError(new Error('La géolocalisation n’est pas disponible dans ce navigateur.')); return; }
    navigator.geolocation.getCurrentPosition(position => {
      setLat(position.coords.latitude); setLng(position.coords.longitude); setError(undefined);
    }, geoError => {
      const message = geoError.code === geoError.PERMISSION_DENIED ? 'Autorisez la géolocalisation dans votre navigateur pour utiliser Ma position.'
        : geoError.code === geoError.POSITION_UNAVAILABLE ? 'Votre position est indisponible.'
          : 'La demande de position a expiré.';
      setError(new Error(message));
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  if (role !== 'RESPONSABLE_COLLECTE') return <PermissionNotice roles={['RESPONSABLE_COLLECTE']} />;
  const points = alerts.filter(a => Number.isFinite(a.latitude) && Number.isFinite(a.longitude));
  return <div className="page-enter">
    <PageTitle kicker="M2 · INTERVENTION TERRAIN" title="Alertes à proximité" description="Recherchez les alertes autour d’un point. Le rayon est exprimé en kilomètres." />
    <Card className="form-grid">
      <label className="field"><span>Latitude</span><input type="number" step="any" min="-90" max="90" className="field-input" value={lat} onChange={e => setLat(e.target.value === '' ? '' : Number(e.target.value))} /></label>
      <label className="field"><span>Longitude</span><input type="number" step="any" min="-180" max="180" className="field-input" value={lng} onChange={e => setLng(e.target.value === '' ? '' : Number(e.target.value))} /></label>
      <label className="field"><span>Rayon (km)</span><input type="number" min="0.1" max="500" step="0.1" className="field-input" value={radius} onChange={e => setRadius(e.target.value === '' ? '' : Number(e.target.value))} /></label>
      <div className="form-actions"><Button type="button" onClick={locate}>Ma position</Button><Button type="button" onClick={() => void search()}>Rechercher</Button></div>
    </Card>
    {Boolean(error) && <ErrorNotice error={error} />}
    {loading ? <Loading /> : searched && !error && alerts.length === 0 ? <Empty>Aucune alerte n’est disponible dans ce rayon.</Empty> : <>
      {points.length > 0 && <div className="map-card" style={{ height: 300, background: '#e9eadf', position: 'relative', borderRadius: 16, margin: '16px 0' }} aria-label="Carte des alertes">
        {points.map(a => <button key={a.id} type="button" title={`${a.type}: ${a.description}`} onClick={() => setSelected(a.id)} style={{ position: 'absolute', left: `${Math.max(0, Math.min(100, ((a.longitude - (Number(lng) - 0.2)) / 0.4) * 100))}%`, top: `${Math.max(0, Math.min(100, 100 - ((a.latitude - (Number(lat) - 0.2)) / 0.4) * 100))}%` }}>●</button>)}
      </div>}
      {alerts.map(a => <Card key={a.id}><button type="button" onClick={() => setSelected(selected === a.id ? undefined : a.id)}><strong>{a.type} · {a.statut}</strong></button>{selected === a.id && <p>{a.description}<br />Verger {a.vergerId} · {new Date(a.dateCreation).toLocaleString()}<br />{a.latitude}, {a.longitude}</p>}</Card>)}
    </>}
  </div>;
}
