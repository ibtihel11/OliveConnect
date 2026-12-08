import type { Role } from '../api/types';

export const homeByRole: Record<Role, string> = {
  AGRICULTEUR: '/vergers',
  RESPONSABLE_COLLECTE: '/recoltes',
  CHEF_EQUIPE: '/tournees',
  RESPONSABLE_LOGISTIQUE: '/ressources/ouvriers',
  RESPONSABLE_PRESSOIR: '/pressoir',
  ADMINISTRATEUR: '/utilisateurs',
};

export const roleLabels: Record<Role, string> = {
  AGRICULTEUR: 'Agriculteur',
  RESPONSABLE_COLLECTE: 'Responsable de collecte',
  CHEF_EQUIPE: 'Chef d’équipe',
  RESPONSABLE_LOGISTIQUE: 'Responsable logistique',
  RESPONSABLE_PRESSOIR: 'Responsable du pressoir',
  ADMINISTRATEUR: 'Administrateur',
};

export const homeFor = (role: Role | null) => (role ? homeByRole[role] : '/carte');
