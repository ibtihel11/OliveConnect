/** Supervision : Actuator (serveur) et historique des imports (contrat à confirmer côté M3). */
import { ApiError, apiRequest } from './client';
import { endpoints } from './endpoints';
import type { HealthStatus, ImportHistorique, MetricResponse } from './types';

export const adminApi = {
  /** Actuator répond 503 quand l'état est DOWN : le corps reste exploitable. */
  health: async (): Promise<HealthStatus> => {
    try { return await apiRequest<HealthStatus>(endpoints.health); }
    catch (e) {
      if (e instanceof ApiError && e.status === 503 && e.payload && typeof e.payload === 'object') return e.payload as HealthStatus;
      throw e;
    }
  },
  metric: (name: string) => apiRequest<MetricResponse>(`${endpoints.metrics}/${name}`),
  importHistory: async (): Promise<ImportHistorique[]> => {
    const data = await apiRequest<unknown>(endpoints.importHistorique);
    const list = Array.isArray(data) ? data : (data as { content?: unknown })?.content;
    return Array.isArray(list) ? (list as ImportHistorique[]) : [];
  },
};
