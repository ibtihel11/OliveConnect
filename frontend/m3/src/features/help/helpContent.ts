export type HelpEntry = { title: string; steps: string[] };

const entries: { match: (path: string) => boolean; entry: HelpEntry }[] = [
  { match: p => p === '/', entry: { title: 'Accueil', steps: ['« Carte des vergers » affiche les vergers de la coopérative.', '« Créer un compte » permet à un adhérent de s’inscrire.'] } },
  { match: p => p === '/connexion', entry: { title: 'Connexion', steps: ['Saisissez votre email et votre mot de passe.', 'Un adhérent sans compte peut s’inscrire avec « Créer un compte ».', 'En cas d’oubli de mot de passe, contactez l’administrateur.'] } },
  { match: p => p === '/carte', entry: { title: 'Carte des vergers', steps: ['Cliquez sur un point pour afficher le verger.', 'Filtrez par nom, variété ou maturité.', 'Les boutons − et + modifient le zoom.'] } },
  { match: p => p.startsWith('/vergers'), entry: { title: 'Vergers & parcelles', steps: ['« Ajouter un verger » : nom, adresse, superficie et position (« Utiliser ma position »).', 'Chaque verger contient au moins une parcelle avec sa variété.', '« Modifier » met à jour un verger.'] } },
  { match: p => p.startsWith('/recoltes'), entry: { title: 'Demandes de récolte', steps: ['« Déclarer une récolte » : verger, quantité estimée et date souhaitée.', '« Urgente » donne la priorité à la demande.', 'Une demande se modifie ou s’annule tant que la tournée n’a pas démarré.', '« Valider » rend la demande disponible pour une tournée.', '« Historique » liste les changements de statut.'] } },
  { match: p => p.startsWith('/tournees'), entry: { title: 'Tournées', steps: ['« Composer une tournée » : date, chef d’équipe et récoltes validées.', 'Dans le détail : démarrer, saisir les quantités récoltées, puis terminer.'] } },
  { match: p => p.startsWith('/alertes'), entry: { title: 'Alertes', steps: ['Choisissez le type et le verger, décrivez la situation puis « Utiliser ma position ».', '« Mes alertes » indique l’avancement du traitement.', '« Prendre en charge », « Résoudre » ou « Transformer en récolte » font avancer une alerte.'] } },
  { match: p => p.startsWith('/notifications'), entry: { title: 'Notifications', steps: ['La cloche du menu indique les messages non lus.', '« Marquer comme lue » ou « Tout marquer comme lu » nettoie la liste.', 'La liste se met à jour automatiquement.'] } },
  { match: p => p.startsWith('/ressources'), entry: { title: 'Ressources', steps: ['« Ajouter » crée une ressource ; « Modifier » et « Supprimer » agissent sur une ligne.', 'Une ressource indisponible n’est pas proposée à l’affectation.'] } },
  { match: p => p.startsWith('/operations/disponibilites'), entry: { title: 'Disponibilités', steps: ['Choisissez un type et une période puis « Rechercher ».', 'Les ressources déjà affectées sur la période sont exclues.'] } },
  { match: p => p.startsWith('/operations/affectations'), entry: { title: 'Affectations', steps: ['Choisissez le type, la ressource, la tournée et la période.', 'Une ressource déjà occupée sur la période est refusée.'] } },
  { match: p => p.startsWith('/operations/calendrier'), entry: { title: 'Calendrier', steps: ['Choisissez une ressource puis « Consulter ».', 'Les dates sont facultatives.'] } },
  { match: p => p.startsWith('/operations/stocks'), entry: { title: 'Stocks bas', steps: ['Un matériel apparaît dès que son stock atteint son seuil minimum.'] } },
  { match: p => p.startsWith('/operations/import'), entry: { title: 'Import', steps: ['Sélectionnez un fichier JSON ou CSV puis « Envoyer le fichier ».', 'Le rapport liste les lignes rejetées et leur motif.'] } },
  { match: p => p.startsWith('/indicateurs'), entry: { title: 'Indicateurs', steps: ['Rendement par verger, délais de collecte et remplissage des bennes.', '« Actualiser » recalcule les indicateurs.'] } },
  { match: p => p.startsWith('/pressoir'), entry: { title: 'Pressoir & réceptions', steps: ['Renseignez le pressoir et sa capacité.', 'Une réception : tournée, benne, poids reçu (kg) et qualité.'] } },
  { match: p => p.startsWith('/utilisateurs'), entry: { title: 'Comptes & variétés', steps: ['« Créer un compte » : le rôle détermine les écrans accessibles.', '« Modifier » permet de désactiver un compte.', 'Ajoutez les variétés d’olives avant la création des vergers.'] } },
];

const fallback: HelpEntry = { title: 'Aide', steps: ['Le menu donne accès à vos écrans.', 'La cloche affiche vos notifications.'] };

export function helpFor(pathname: string): HelpEntry {
  return entries.find(e => e.match(pathname))?.entry ?? fallback;
}
