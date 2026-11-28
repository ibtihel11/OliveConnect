/** Client des endpoints M1 (auth, comptes, vergers, récoltes, tournées) : contrats du cadrage + ajouts documentés. */
import { apiRequest } from './client';
import { endpoints } from './endpoints';
import type {
  AuthResult, AvancementInput, Page, ProfilUpdateInput, Recolte, RecolteInput, RegisterInput, StatutRecolte,
  StatutTournee, StatutVerger, Tournee, TourneeInput, Utilisateur, UtilisateurCreateInput, UtilisateurResume,
  UtilisateurUpdateInput, Variete, Verger, VergerInput, Role,
} from './types';

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
const enc = encodeURIComponent;
function query(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const m1Api = {
  // --- authentification et comptes
  register: (payload: RegisterInput) => apiRequest<Utilisateur>(endpoints.m1.register, json('POST', payload)),
  login: (email: string, motDePasse: string) => apiRequest<AuthResult>(endpoints.m1.login, json('POST', { email, motDePasse })),
  me: () => apiRequest<Utilisateur>(endpoints.m1.me),
  updateMe: (payload: ProfilUpdateInput) => apiRequest<Utilisateur>(endpoints.m1.me, json('PUT', payload)),
  chefsEquipe: () => apiRequest<UtilisateurResume[]>(`${endpoints.m1.users}/chefs-equipe`),
  users: (page = 0, role?: Role) => apiRequest<Page<Utilisateur>>(`${endpoints.m1.users}${query({ page, size: 20, role })}`),
  createUser: (payload: UtilisateurCreateInput) => apiRequest<Utilisateur>(endpoints.m1.users, json('POST', payload)),
  updateUser: (id: string, payload: UtilisateurUpdateInput) => apiRequest<Utilisateur>(`${endpoints.m1.users}/${enc(id)}`, json('PUT', payload)),
  deleteUser: (id: string) => apiRequest<void>(`${endpoints.m1.users}/${enc(id)}`, json('DELETE')),

  // --- variétés
  varietes: () => apiRequest<Variete[]>(endpoints.m1.varietes),
  createVariete: (nom: string, description: string) => apiRequest<Variete>(endpoints.m1.varietes, json('POST', { nom, description })),

  // --- vergers
  vergers: (page = 0, size = 20, statut?: StatutVerger) => apiRequest<Page<Verger>>(`${endpoints.m1.vergers}${query({ page, size, statut })}`),
  createVerger: (payload: VergerInput) => apiRequest<Verger>(endpoints.m1.vergers, json('POST', payload)),
  updateVerger: (id: string, payload: VergerInput) => apiRequest<Verger>(`${endpoints.m1.vergers}/${enc(id)}`, json('PUT', payload)),

  // --- récoltes
  recoltes: (filters: { statut?: StatutRecolte; vergerId?: string; page?: number; size?: number } = {}) =>
    apiRequest<Page<Recolte>>(`${endpoints.m1.recoltes}${query({ page: filters.page ?? 0, size: filters.size ?? 20, statut: filters.statut, vergerId: filters.vergerId })}`),
  createRecolte: (payload: RecolteInput) => apiRequest<Recolte>(endpoints.m1.recoltes, json('POST', payload)),
  updateRecolte: (id: string, payload: RecolteInput) => apiRequest<Recolte>(`${endpoints.m1.recoltes}/${enc(id)}`, json('PUT', payload)),
  validateRecolte: (id: string) => apiRequest<Recolte>(`${endpoints.m1.recoltes}/${enc(id)}/valider`, json('PATCH')),
  cancelRecolte: (id: string) => apiRequest<Recolte>(`${endpoints.m1.recoltes}/${enc(id)}/annuler`, json('PATCH')),

  // --- tournées
  tournees: (page = 0, statut?: StatutTournee) => apiRequest<Page<Tournee>>(`${endpoints.m1.tournees}${query({ page, size: 20, statut })}`),
  tournee: (id: string) => apiRequest<Tournee>(`${endpoints.m1.tournees}/${enc(id)}`),
  createTournee: (payload: TourneeInput) => apiRequest<Tournee>(endpoints.m1.tournees, json('POST', payload)),
  updateTourneeProgress: (id: string, payload: AvancementInput) => apiRequest<Tournee>(`${endpoints.m1.tournees}/${enc(id)}/avancement`, json('PATCH', payload)),
  cancelTournee: (id: string) => apiRequest<Tournee>(`${endpoints.m1.tournees}/${enc(id)}/annuler`, json('PATCH')),
};
