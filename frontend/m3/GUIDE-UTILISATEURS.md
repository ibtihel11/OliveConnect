# OliveConnect · Guide d'accès par acteur

## 1. Créer les comptes (une seule fois)

Le mot de passe est identique pour tous les comptes : **`Olive2026!`**

Avec la base MongoDB démarrée, depuis le dossier qui contient `creer-comptes.js` :

```
mongosh "mongodb://localhost:27017" creer-comptes.js
```

Ou dans MongoDB Compass : ouvrir la console **MONGOSH** (en bas), coller le contenu du fichier, Entrée.
Le script est rejouable sans risque : il met à jour les comptes existants.

## 2. Comptes

| Acteur | Email | Arrive sur |
|---|---|---|
| Agriculteur 1 | agriculteur1@oliveconnect.tn | Vergers |
| Agriculteur 2 | agriculteur2@oliveconnect.tn | Vergers |
| Responsable de collecte | collecte@oliveconnect.tn | Récoltes |
| Chef d'équipe | chef@oliveconnect.tn | Tournées |
| Responsable logistique | logistique@oliveconnect.tn | Ressources |
| Responsable du pressoir | pressoir@oliveconnect.tn | Pressoir |
| Responsable du pressoir (2) | pressoir2@oliveconnect.tn | Pressoir |
| Administrateur | admin@oliveconnect.tn | Comptes & variétés |
| Visiteur | aucun compte | Accueil et carte publique |

Un adhérent peut aussi créer son propre compte agriculteur : **Accueil ▸ Créer un compte**.

## 3. Qu'est-ce que le « jeton » ?

Le jeton (JWT) est le justificatif que le serveur remet à la connexion. Le navigateur le renvoie automatiquement à chaque demande pour prouver qui vous êtes et quel est votre rôle. Il remplace l'envoi du mot de passe à chaque page.

- Il **ne peut pas être supprimé** : c'est ce qui rend les accès sécurisés. Sans lui, le serveur ne saurait pas qui fait la demande.
- Il est désormais **invisible** : plus aucun champ « jeton » dans l'interface. Vous saisissez seulement email et mot de passe.
- « Déconnexion » l'efface du navigateur ; une session expirée ramène à la page de connexion.

## 4. Où sont les notifications

Pour tout acteur connecté :

- **Cloche** dans la barre du haut : la pastille rouge indique le nombre de messages non lus.
- **Un bandeau** apparaît en bas à droite dès qu'une nouvelle notification arrive (vérification toutes les 15 secondes, sans recharger la page).
- **Page complète** : cliquer sur la cloche, ou menu **Alertes ▸ Notifications**. On peut « Marquer comme lue » ou « Tout marquer comme lu ».

Chaque acteur ne reçoit que **ses** notifications : le serveur les filtre selon le compte connecté.

## 5. Espace de chaque acteur

### Visiteur
Accueil public et **Suivi ▸ Carte des vergers**. Aucune connexion.

### Agriculteur
1. **Collectes ▸ Vergers & parcelles** : « Ajouter un verger » (nom, adresse, superficie, « Utiliser ma position », parcelles).
2. **Collectes ▸ Demandes de récolte** : « Déclarer une récolte » (verger, quantité estimée, date, « Urgente » si besoin). « Modifier » et « Annuler » restent possibles tant que la tournée n'a pas démarré.
3. **Alertes ▸ Alertes agricoles** : signaler maturité, pluie ou ravageurs ; « Mes alertes » montre l'avancement.
4. **Notifications** : collecte prévue, alerte prise en charge ou résolue, récolte urgente planifiée.

### Responsable de collecte
1. **Alertes ▸ Alertes agricoles** : « Prendre en charge », « Résoudre », « Transformer en récolte » (crée une demande urgente).
2. **Collectes ▸ Demandes de récolte** : « Valider » les demandes.
3. **Collectes ▸ Tournées** : « Composer une tournée » (date, chef d'équipe, récoltes validées).
4. **Ressources ▸ Disponibilités / Affectations** : vérifier et réserver les ressources.
5. **Suivi ▸ Indicateurs** : rendement, délais, remplissage des bennes.
6. **Notifications** : nouvelle alerte signalée.

### Chef d'équipe
**Collectes ▸ Tournées** : ouvrir une tournée, « Démarrer la tournée », saisir les quantités récoltées, « Terminer ».

### Responsable logistique
1. **Ressources ▸ Ouvriers / Tracteurs / Bennes / Matériels** : ajouter, modifier, supprimer.
2. **Disponibilités** : ressources libres sur une période.
3. **Affectations** : réserver une ressource pour une tournée (un chevauchement est refusé).
4. **Calendrier** : affectations d'une ressource.
5. **Stocks bas** : matériel à réapprovisionner.
6. **Importer** : fichier JSON ou CSV, avec rapport des lignes rejetées.

### Responsable du pressoir
**Suivi ▸ Pressoir & réceptions** : renseigner le pressoir, puis « Enregistrer une réception » (tournée, benne, poids en kg, qualité).

### Administrateur
**Administration ▸ Comptes & variétés** : créer les comptes du personnel (le rôle choisi détermine les écrans visibles), désactiver un compte, ajouter les variétés d'olives. **Suivi ▸ Indicateurs** est aussi accessible.

## 6. Scénario de démonstration complet

1. **agriculteur1** : déclare une récolte sur « Verger Sfax Nord ».
2. **collecte** : « Valider » la récolte, puis « Composer une tournée » avec le chef d'équipe.
3. **logistique** : « Affectations », réserve un tracteur et une benne pour la tournée.
4. **chef** : « Démarrer la tournée », saisit les quantités, « Terminer ».
5. **pressoir** : « Enregistrer une réception » (tournée, benne, poids, qualité).
6. **collecte** ou **admin** : **Indicateurs** montre le rendement calculé.

Scénario alerte : **agriculteur1** crée une alerte ▸ **collecte** la prend en charge ▸ le bandeau apparaît chez l'agriculteur.
Ouvrir deux fenêtres, dont une en navigation privée, permet de voir deux acteurs en même temps.

## 7. Si la connexion échoue

- « Email ou mot de passe incorrect » alors que le script s'est bien exécuté : vérifier dans Compass, base du backend, collection `utilisateurs`, que les champs portent bien les noms `nom`, `prenom`, `email`, `motDePasse`, `role`, `actif`. Inscrire un compte test depuis le formulaire et comparer son document avec ceux du script.
- « Le serveur est injoignable » : le backend n'est pas lancé, ou `VITE_API_BASE_URL` (fichier `.env`) ne correspond pas à son port. Relancer `npm run dev` après modification.
