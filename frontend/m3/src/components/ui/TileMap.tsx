/** Mini-carte OpenStreetMap en SVG (sans dépendance), centrée sur un point, avec cercle de rayon et marqueurs. */
export type MapMarker = { id: string; lat: number; lng: number; color: string; label: string };

const EARTH = 40075016.686;
const W = 1000;
const H = 600;

export function zoomForRadius(lat: number, meters: number, halfPx = 220) {
  const z = Math.floor(Math.log2((halfPx * EARTH * Math.cos((lat * Math.PI) / 180)) / (256 * Math.max(meters, 1))));
  return Math.min(16, Math.max(4, z));
}

export function TileMap({ center, zoom, radiusMeters, markers, selectedId, onSelect }: {
  center: { lat: number; lng: number }; zoom: number; radiusMeters?: number;
  markers: MapMarker[]; selectedId?: string | null; onSelect?: (id: string) => void;
}) {
  const n = 2 ** zoom;
  const toTile = (lat: number, lng: number) => ({
    x: ((lng + 180) / 360) * n,
    y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n,
  });
  const c = toTile(center.lat, center.lng);
  const px = (lat: number, lng: number) => { const t = toTile(lat, lng); return { x: W / 2 + (t.x - c.x) * 256, y: H / 2 + (t.y - c.y) * 256 }; };
  const tiles: { key: string; src: string; left: number; top: number }[] = [];
  for (let x = Math.floor(c.x) - 2; x <= Math.floor(c.x) + 2; x++) {
    for (let y = Math.floor(c.y) - 2; y <= Math.floor(c.y) + 2; y++) {
      if (y < 0 || y >= n) continue;
      const wrapped = ((x % n) + n) % n;
      tiles.push({ key: `${x}-${y}`, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${y}.png`, left: W / 2 + (x - c.x) * 256, top: H / 2 + (y - c.y) * 256 });
    }
  }
  const metersPerPx = (EARTH * Math.cos((center.lat * Math.PI) / 180)) / (256 * n);
  const radiusPx = radiusMeters ? radiusMeters / metersPerPx : 0;

  return <div className="map-viewport tile-map">
    <svg className="orchard-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Carte des alertes proches">
      <rect width={W} height={H} fill="#e5eadb" />
      {tiles.map(t => <image key={t.key} x={t.left} y={t.top} width="256" height="256" href={t.src} preserveAspectRatio="none" />)}
      {radiusPx > 0 && <circle cx={W / 2} cy={H / 2} r={radiusPx} fill="#c5e86c33" stroke="#526b36" strokeWidth="2" strokeDasharray="8 6" />}
      <path d={`M${W / 2 - 10} ${H / 2}h20M${W / 2} ${H / 2 - 10}v20`} stroke="#173b2b" strokeWidth="3" />
      {markers.map(m => {
        const p = px(m.lat, m.lng);
        const selected = selectedId === m.id;
        return <g key={m.id} className={`map-point${selected ? ' selected' : ''}`} onClick={() => onSelect?.(m.id)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onSelect?.(m.id)}>
          <circle cx={p.x} cy={p.y} r="17" className="map-point-halo" />
          <circle cx={p.x} cy={p.y} r="8" className="map-point-dot" style={{ fill: m.color }} />
          <circle cx={p.x} cy={p.y} r="3" fill="#fff" />
          <title>{m.label}</title>
        </g>;
      })}
    </svg>
  </div>;
}
