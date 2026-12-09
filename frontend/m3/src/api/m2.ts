/** Client des endpoints M2 effectivement livrés. */
import { apiRequest } from './client';
import { endpoints } from './endpoints';
import type { Page } from './types';

export interface AlertItem { id:string; type:string; description:string; vergerId:string; latitude:number; longitude:number; dateCreation:string; statut:string }
export interface NotificationItem { id:string; titre:string; message:string; dateEnvoi:string; lu:boolean }
export const m2Api = {
  createAlert: (payload:{type:string;description:string;vergerId:string;latitude:number;longitude:number}) => apiRequest<AlertItem>(endpoints.m2.alertes,{method:'POST',body:JSON.stringify(payload)}),
  alerts: (statut?:string) => apiRequest<unknown>(`${endpoints.m2.alertes}${statut?`?statut=${encodeURIComponent(statut)}`:''}`),
  myAlerts: () => apiRequest<Page<AlertItem>>(`${endpoints.m2.alertes}/mes-alertes`),
  nearbyAlerts: (lat:number,lng:number,rayon:number) => {
    const params = new URLSearchParams({ lat: String(lat), lng: String(lng), rayon: String(rayon) });
    return apiRequest<AlertItem[]>(`${endpoints.m2.alertes}/proches?${params.toString()}`);
  },
  takeAlert: (id:string) => apiRequest<unknown>(`${endpoints.m2.alertes}/${encodeURIComponent(id)}/prendre-en-charge`,{method:'PATCH'}),
  resolveAlert: (id:string) => apiRequest<unknown>(`${endpoints.m2.alertes}/${encodeURIComponent(id)}/resoudre`,{method:'PATCH'}),
  convertAlertToHarvest: (id:string) => apiRequest<unknown>(`${endpoints.m2.alertes}/${encodeURIComponent(id)}/transformer-en-recolte`,{method:'PATCH'}),
  notifications: () => apiRequest<Page<NotificationItem>>(endpoints.m2.notifications),
  unreadCount: () => apiRequest<{count:number}>(`${endpoints.m2.notifications}/non-lues/count`),
  markNotificationRead: (id:string) => apiRequest<NotificationItem>(`${endpoints.m2.notifications}/${encodeURIComponent(id)}/lu`,{method:'PATCH'}),
};
