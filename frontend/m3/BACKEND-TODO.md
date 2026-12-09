# Points à régler côté backend

Le front est prêt pour ces écrans. Trois points dépendent du serveur Spring Boot.

## 1. Supervision du serveur (Administrateur)
La page `/supervision/serveur` appelle `/actuator/health` et `/actuator/metrics/{nom}` avec le JWT.
- `management.endpoints.web.exposure.include=health,info,metrics` (déjà dans le cadrage).
- Autoriser `/actuator/**` à l'ADMINISTRATEUR dans Spring Security (ou `permitAll` pour `health`).
- Facultatif : `management.endpoint.health.show-details=when-authorized` pour voir `mongo` et `diskSpace`.

## 2. Supervision des imports (Administrateur) : endpoint à créer par M3
```
GET /api/ressources/import/historique      rôle : ADMINISTRATEUR (et RESPONSABLE_LOGISTIQUE)
-> [ { "id": "i1", "date": "2026-12-08T16:00:00", "fichier": "ouvriers.csv", "auteur": "logistique@...",
       "totalLignes": 40, "nombreImportes": 37, "nombreRejetes": 3,
       "erreurs": [ { "ligne": 12, "motif": "immatriculation manquante" } ] } ]
```
Enregistrer un document dans une collection `imports` à la fin de chaque import (manuel et `@Scheduled`).
Tant que l'endpoint n'existe pas, la page affiche un message clair et reste vide.

## 3. Tableau de bord du pressoir
`/pressoir/indicateurs` fonctionne déjà à partir de `GET /api/receptions` et `GET /api/pressoirs`.
Pour afficher aussi le remplissage des bennes et le rendement, ouvrir au Responsable du pressoir :
`/api/dashboard/remplissage-bennes` et `/api/dashboard/rendement`
(`@PreAuthorize("hasAnyRole('RESPONSABLE_COLLECTE','ADMINISTRATEUR','RESPONSABLE_PRESSOIR')")`).

## 4. Alertes proches : unité du rayon
`GET /api/alertes/proches?lat=&lng=&rayon=` : le front envoie le rayon en **kilomètres**.
Si le backend attend des mètres, changer `RADIUS_UNIT` en `'m'` dans `src/features/m2/NearbyAlertsPage.tsx`.

## 5. Notifications des autres rôles
Chef d'équipe, logistique et pressoir ne reçoivent rien tant que `NotificationService` ne crée pas de notifications pour eux.
