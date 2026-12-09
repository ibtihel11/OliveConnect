import { ApiError, apiRequest } from './client';
import { endpoints } from './endpoints';
import type { Alerte, AlerteInput, AppNotification, HistoriqueAlerte, StatutAlerte, TypeAlerte, VergerOption } from './types';

type Raw = Record<string, unknown>;

const text = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));

/** Accepte un tableau simple ou une page { content: [...] }. */
function toList(data: unknown): Raw[] {
  if (Array.isArray(data)) return data as Raw[];
  if (data && typeof data === 'object' && Array.isArray((data as Raw).content)) return (data as Raw).content as Raw[];
  return [];
}

function normAlerte(r: Raw): Alerte {
  // Position : soit latitude/longitude à plat, soit GeoJSON { coordinates: [lng, lat] }
  const coords = (r.location as { coordinates?: number[] } | undefined)?.coordinates;
  const latitude = typeof r.latitude === 'number' ? r.latitude : coords?.[1] ?? null;
  const longitude = typeof r.longitude === 'number' ? r.longitude : coords?.[0] ?? null;
  const historique = (Array.isArray(r.historique) ? r.historique : []) as Raw[];
  return {
    id: String(r.id ?? r._id ?? ''),
    type: r.type as TypeAlerte,
    description: text(r.description) ?? '',
    vergerId: text(r.vergerId) ?? '',
    agriculteurId: text(r.agriculteurId),
    statut: r.statut as StatutAlerte,
    dateCreation: text(r.dateCreation),
    priseEnChargeParId: text(r.priseEnChargeParId),
    latitude, longitude,
    historique: historique.map((h): HistoriqueAlerte => ({
      statut: h.statut as StatutAlerte, date: text(h.date), auteurId: text(h.auteurId),
    })),
  };
}

function normNotification(r: Raw): AppNotification {
  return {
    id: String(r.id ?? r._id ?? ''),
    titre: text(r.titre) ?? '',
    message: text(r.message) ?? '',
    dateEnvoi: text(r.dateEnvoi),
    lu: r.lu === true,
  };
}

const base = endpoints.m2.alertes;
const enc = encodeURIComponent;

export const m2Api = {
  /** Agriculteur : liste de ses vergers pour le formulaire de signalement. */
  vergers: async (): Promise<VergerOption[]> =>
    toList(await apiRequest<unknown>('/api/vergers?page=0&size=100')).map(v => ({ id: String(v.id ?? v._id), nom: text(v.nom) ?? String(v.id) })),

  createAlert: async (input: AlerteInput) =>
    normAlerte(await apiRequest<Raw>(base, { method: 'POST', body: JSON.stringify(input) })),

  alerts: async (statut?: StatutAlerte) =>
    toList(await apiRequest<unknown>(`${base}${statut ? `?statut=${enc(statut)}` : ''}`)).map(normAlerte),

  myAlerts: async () => toList(await apiRequest<unknown>(`${base}/mes-alertes`)).map(normAlerte),

  nearbyAlerts: async (lat: number, lng: number, rayon: number) =>
    toList(await apiRequest<unknown>(`${base}/proches?lat=${lat}&lng=${lng}&rayon=${rayon}`)).map(normAlerte),

  takeAlert: async (id: string) => normAlerte(await apiRequest<Raw>(`${base}/${enc(id)}/prendre-en-charge`, { method: 'PATCH' })),
  resolveAlert: async (id: string) => normAlerte(await apiRequest<Raw>(`${base}/${enc(id)}/resoudre`, { method: 'PATCH' })),

  /** Le contrat de l'étape 1 dit POST, le code existant disait PATCH : on essaie POST puis PATCH si 405. */
  convertAlertToHarvest: async (id: string) => {
    const url = `${base}/${enc(id)}/transformer-en-recolte`;
    try { return await apiRequest<unknown>(url, { method: 'POST' }); }
    catch (e) {
      if (e instanceof ApiError && e.status === 405) return apiRequest<unknown>(url, { method: 'PATCH' });
      throw e;
    }
  },

  notifications: async () => toList(await apiRequest<unknown>(endpoints.m2.notifications)).map(normNotification),
  markNotificationRead: (id: string) => apiRequest<unknown>(`${endpoints.m2.notifications}/${enc(id)}/lu`, { method: 'PATCH' }),
};