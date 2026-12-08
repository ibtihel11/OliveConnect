export interface Page<T> { content: T[]; page: number; size: number; totalElements: number }
export interface ApiErrorPayload { timestamp?: string; status?: number; error?: string; message?: string; path?: string }

export interface Ouvrier { id: string; nom: string; disponibilite: boolean; specialite: string; saisonnier: boolean }
export interface OuvrierInput { nom: string; disponibilite: boolean; specialite: string; saisonnier: boolean }
export interface Tracteur { id: string; nom: string; disponibilite: boolean; immatriculation: string; puissance: number }
export interface TracteurInput { nom: string; disponibilite: boolean; immatriculation: string; puissance: number }
export interface Benne { id: string; nom: string; disponibilite: boolean; capacite: number; immatriculation: string }
export interface BenneInput { nom: string; disponibilite: boolean; capacite: number; immatriculation: string }
export interface Materiel { id: string; nom: string; disponibilite: boolean; type: string; quantiteStock: number; seuilMinimum: number }
export interface MaterielInput { nom: string; disponibilite: boolean; type: string; quantiteStock: number; seuilMinimum: number }
export type ResourceRecord = Ouvrier | Tracteur | Benne | Materiel;
export type ResourceInput = OuvrierInput | TracteurInput | BenneInput | MaterielInput;
export type RessourceType = 'OUVRIER' | 'TRACTEUR' | 'BENNE' | 'MATERIEL';

export interface Affectation {
  id: string; ressourceId: string; ressourceType: RessourceType; tourneeId: string;
  dateDebut: string; dateFin: string; statut: string;
}
export interface AffectationInput {
  ressourceId: string; ressourceType: RessourceType; tourneeId: string;
  dateDebut: string; dateFin: string; statut: string;
}
export interface CalendrierAffectation { id: string; dateDebut: string; dateFin: string; statut: string }
export interface CalendrierRessource {
  id: string; nom: string; typeRessource: string; disponibilite: boolean;
  periodeDemandee: { debut: string; fin: string } | null; affectations: CalendrierAffectation[];
}
export interface ImportErreur { ligne: number; motif: string }
export interface ImportRapport { totalLignes: number; nombreImportes: number; nombreRejetes: number; erreurs: ImportErreur[] }

export interface VergerCartePublique { id: string; nom: string; latitude: number; longitude: number; niveauMaturite: number | null; typeOlives: string | null }
export interface ReleveRecent { date: string; niveauMaturite: number }
export interface MeteoRecente { dateReleve: string; temperature: number | null; humidite: number | null; precipitation: number | null }
export interface VergerCarte extends VergerCartePublique {
  adresse: string; superficie: number | null; statutVerger: string; statutRecolte: string | null;
  dateDernierReleve: string | null; derniersReleves: ReleveRecent[]; meteo: MeteoRecente | null;
}
export interface RendementVerger {
  vergerId: string; nomVerger: string; superficie: number | null; quantiteRecolteeKg: number | null;
  poidsRecuPressoirKg: number | null; rendementKgParHa: number | null; tauxReceptionPourcent: number | null; nombreTournees: number;
}
export interface DelaisDashboard {
  nombreRecoltes: number; delaiMoyenJours: number | null; delaiMinJours: number | null; delaiMaxJours: number | null;
  parType: { urgente: boolean; nombreRecoltes: number; delaiMoyenJours: number | null }[];
  parVerger: { vergerId: string; nomVerger: string; nombreRecoltes: number; delaiMoyenJours: number | null }[];
}
export interface RemplissageBennes {
  nombreReceptions: number; tauxRemplissageMoyenPourcent: number | null;
  parBenne: { benneId: string; immatriculation: string; capaciteKg: number; nombreReceptions: number; poidsMoyenKg: number; tauxRemplissageMoyenPourcent: number; tauxRemplissageMaxPourcent: number }[];
}
export interface Pressoir { id: string; nom: string; adresse: string; capaciteTraitement: number; responsableId: string }
export interface PressoirInput { nom: string; adresse: string; capaciteTraitement: number }
export type QualiteReception = 'EXCELLENTE' | 'BONNE' | 'MOYENNE' | 'MAUVAISE';
export interface Reception { id: string; tourneeId: string; benneId: string; pressoirId: string; dateReception: string; poids: number; qualite: QualiteReception }
export interface ReceptionInput { tourneeId: string; benneId: string; pressoirId: string; poids: number; qualite: QualiteReception }

// ---- Rôles et énumérations communes (cadrage / UML) ----
export type Role = 'AGRICULTEUR' | 'RESPONSABLE_COLLECTE' | 'CHEF_EQUIPE' | 'RESPONSABLE_LOGISTIQUE' | 'RESPONSABLE_PRESSOIR' | 'ADMINISTRATEUR';
export type StatutAlerte = 'NOUVELLE' | 'PRISE_EN_CHARGE' | 'RESOLUE';
export type TypeAlerte = 'MATURITE' | 'PLUIE' | 'RAVAGEURS';
export type StatutRecolte = 'EN_ATTENTE' | 'VALIDEE' | 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
export type StatutTournee = 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';

// ---- M1 : auth, vergers, récoltes, tournées ----
export type StatutVerger = 'EN_ATTENTE' | 'EN_RECOLTE' | 'RECOLTE_TERMINEE';
export interface Utilisateur { id: string; nom: string; prenom: string; email: string; telephone: string | null; role: Role; actif: boolean }
export interface UtilisateurResume { id: string; nom: string; prenom: string }
export interface AuthResult { token: string; type: string; utilisateur: Utilisateur }
export interface RegisterInput { nom: string; prenom: string; email: string; motDePasse: string; telephone?: string }
export interface UtilisateurCreateInput { nom: string; prenom: string; email: string; motDePasse: string; telephone?: string; role: Role }
export interface UtilisateurUpdateInput { nom: string; prenom: string; telephone?: string; role: Role; actif: boolean; motDePasse?: string }
export interface ProfilUpdateInput { nom: string; prenom: string; telephone?: string; ancienMotDePasse?: string; nouveauMotDePasse?: string }
export interface Variete { id: string; nom: string; description: string | null }
export interface ParcelleDto { id?: string; nom: string; superficie: number; varieteId: string }
export interface Verger {
  id: string; nom: string; adresse: string; superficie: number; latitude: number | null; longitude: number | null;
  statut: StatutVerger; agriculteurId: string; varieteDominanteId: string; parcelles: ParcelleDto[]; derniersReleves: ReleveRecent[];
}
export interface VergerInput {
  nom: string; adresse: string; superficie: number; latitude: number; longitude: number;
  varieteDominanteId: string; parcelles: ParcelleDto[];
}
export interface HistoriqueRecolte { statut: StatutRecolte; date: string; auteurId: string }
export interface Recolte {
  id: string; vergerId: string; agriculteurId: string; tourneeId: string | null; dateSouhaitee: string | null;
  quantiteEstimee: number; quantiteRecoltee: number | null; urgente: boolean; alerteId: string | null;
  statut: StatutRecolte; historiqueStatuts: HistoriqueRecolte[];
}
export interface RecolteInput { vergerId: string; dateSouhaitee?: string; quantiteEstimee: number; urgente: boolean }
export interface Tournee {
  id: string; dateDebut: string; dateFin: string | null; statut: StatutTournee; responsableCollecteId: string;
  chefEquipeId: string; recolteIds: string[]; recoltes?: Recolte[];
}
export interface TourneeInput { dateDebut: string; dateFin?: string; chefEquipeId: string; recolteIds: string[] }
export interface AvancementInput {
  statut?: StatutTournee;
  recoltes?: { recolteId: string; quantiteRecoltee?: number; statutVerger?: StatutVerger }[];
}

// ---- M2 : alertes et notifications ----
export interface HistoriqueAlerte { statut: StatutAlerte; date: string | null; auteurId: string | null }
export interface Alerte {
  id: string; type: TypeAlerte; description: string; vergerId: string; agriculteurId: string | null;
  statut: StatutAlerte; dateCreation: string | null; priseEnChargeParId: string | null;
  latitude: number | null; longitude: number | null; historique: HistoriqueAlerte[];
}
export interface AlerteInput { type: TypeAlerte; description: string; vergerId: string; latitude: number; longitude: number }
export interface AppNotification { id: string; titre: string; message: string; dateEnvoi: string | null; lu: boolean }
export interface VergerOption { id: string; nom: string }
