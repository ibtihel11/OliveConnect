import { useMemo, useState, type FormEvent } from 'react';
import { m2Api } from '../../api/m2';
import type { Alerte, StatutAlerte } from '../../api/types';
import { Button, Card } from '../../components/ui/Primitives';
import { TileMap, zoomForRadius, type MapMarker } from '../../components/ui/TileMap';
import { Empty, ErrorNotice, PageTitle } from '../common/states';
import { formatDate } from './NotificationsPage';

/** Unité du paramètre `rayon` attendu par GET /api/alertes/proches. À passer à 'm' si le backend travaille en mètres. */
const RADIUS_UNIT: 'km' | 'm' = 'km';
const toMeters = (r: number) => (RADIUS_UNIT === 'km' ? r * 1000 : r);

const color: Record<StatutAlerte, string> = { NOUVELLE: '#b5543a', PRISE_EN_CHARGE: '#c9a227', RESOLUE: '#526b36' };
const badge: Record<StatutAlerte, string> = { NOUVELLE: 'badge-negative', PRISE_EN_CHARGE: 'badge-warning', RESOLUE: 'badge-positive' };

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Responsable de collecte : recherche géospatiale des alertes autour d'un point (index 2dsphere). */
export function NearbyAlertsPage() {
  const [form, setForm] = useState({ lat: '34.7406', lng: '10.7603', rayon: '10' });
  const [searched, setSearched] = useState<{ lat: number; lng: number; rayon: number } | null>(null);
  const [alerts, setAlerts] = useState<Alerte[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<unknown>();
  const [geoMsg, setGeoMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  function locate() {
    if (!navigator.geolocation) { setGeoMsg('La géolocalisation n’est pas disponible sur cet appareil.'); return; }
    setGeoMsg('Localisation en cours…');
    navigator.geolocation.getCurrentPosition(
      p => { set('lat', p.coords.latitude.toFixed(6)); set('lng', p.coords.longitude.toFixed(6)); setGeoMsg('Position renseignée.'); },
      () => setGeoMsg('Position refusée ou indisponible : saisissez les coordonnées à la main.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    const lat = Number(form.lat), lng = Number(form.lng), rayon = Number(form.rayon);
    if ([lat, lng, rayon].some(Number.isNaN) || form.lat === '' || form.lng === '' || form.rayon === '') { setError(new Error('Renseignez la latitude, la longitude et le rayon.')); return; }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) { setError(new Error('Coordonnées hors limites (latitude −90 à 90, longitude −180 à 180).')); return; }
    if (rayon <= 0) { setError(new Error('Le rayon doit être strictement positif.')); return; }
    setBusy(true);
    try {
      const found = await m2Api.nearbyAlerts(lat, lng, rayon);
      setAlerts(found); setSearched({ lat, lng, rayon }); setSelected(null);
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  const rows = useMemo(() => {
    if (!searched) return [];
    return alerts
      .map(a => ({ a, d: a.latitude !== null && a.longitude !== null ? distanceKm(searched.lat, searched.lng, a.latitude, a.longitude) : null }))
      .sort((x, y) => (x.d ?? Infinity) - (y.d ?? Infinity));
  }, [alerts, searched]);

  const markers: MapMarker[] = rows
    .filter(r => r.a.latitude !== null && r.a.longitude !== null)
    .map(r => ({ id: r.a.id, lat: r.a.latitude!, lng: r.a.longitude!, color: color[r.a.statut] ?? '#9a9a8c', label: `${r.a.type} · ${r.a.description}` }));

  return <div className="page-enter">
    <PageTitle title="Alertes proches d’un point" />
    {error ? <ErrorNotice error={error} /> : null}
    <Card className="form-card">
      <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RECHERCHE GÉOSPATIALE</span><h2>Autour d’un point</h2></div></div>
      <form className="form-grid" onSubmit={search}>
        <label className="field"><span>Latitude</span><input className="field-input" type="number" step="any" required value={form.lat} onChange={e => set('lat', e.target.value)} /></label>
        <label className="field"><span>Longitude</span><input className="field-input" type="number" step="any" required value={form.lng} onChange={e => set('lng', e.target.value)} /></label>
        <label className="field"><span>Rayon ({RADIUS_UNIT})</span><input className="field-input" type="number" step="any" min="0" required value={form.rayon} onChange={e => set('rayon', e.target.value)} /></label>
        <div className="form-actions geo-row">
          <span className="subtle-note">{geoMsg}</span>
          <Button variant="secondary" type="button" onClick={locate}>Ma position</Button>
          <Button disabled={busy}>{busy ? 'Recherche…' : 'Rechercher'}</Button>
        </div>
      </form>
    </Card>

    {searched && <>
      <Card className="table-card">
        <div className="card-heading"><div><span className="eyebrow eyebrow-dark">RÉSULTATS</span><h2>{rows.length} alerte{rows.length > 1 ? 's' : ''} dans un rayon de {searched.rayon} {RADIUS_UNIT}</h2></div></div>
        {rows.length === 0 ? <Empty>Aucune alerte dans cette zone.</Empty> : <>
          <TileMap center={searched} zoom={zoomForRadius(searched.lat, toMeters(searched.rayon))} radiusMeters={toMeters(searched.rayon)} markers={markers} selectedId={selected} onSelect={setSelected} />
          <p className="subtle-note">Rouge : nouvelle · Jaune : prise en charge · Vert : résolue · La croix marque le point de recherche.</p>
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Distance</th><th>Création</th><th>Type</th><th>Verger</th><th>Description</th><th>Statut</th></tr></thead>
            <tbody>{rows.map(({ a, d }) => <tr key={a.id} className={selected === a.id ? 'is-selected' : undefined} onClick={() => setSelected(a.id)}>
              <td>{d === null ? '—' : `${d.toFixed(1)} km`}</td><td>{formatDate(a.dateCreation)}</td><td>{a.type}</td><td>{a.vergerId}</td><td>{a.description}</td>
              <td><span className={`badge ${badge[a.statut] ?? 'badge-neutral'}`}>{a.statut}</span></td>
            </tr>)}</tbody>
          </table></div>
        </>}
      </Card>
      <p className="map-credit">© contributeurs OpenStreetMap</p>
    </>}
  </div>;
}
