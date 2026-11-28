# M1 · Collectes et vergers : état de livraison

## Livré (backend)
- **Auth/comptes** : `POST /api/auth/register` (toujours un AGRICULTEUR), `POST /api/auth/login` (JWT `sub` = id, claim `role`), `GET/PUT /api/utilisateurs/me`, CRUD administrateur sur `/api/utilisateurs`. Mots de passe BCrypt.
- **Vergers** : `GET/POST /api/vergers`, `GET/PUT /api/vergers/{id}`. Parcelles imbriquées, `location` GeoJSON (2dsphere), `derniersReleves` conservés (écrits par M4). Un agriculteur ne voit/modifie que les siens.
- **Récoltes** : déclaration (planifiée/urgente), consultation filtrée, modification, `annuler` (409 « Annulation interdite : la tournée a démarré »), `valider`. Historique des statuts imbriqué.
- **Tournées** : `POST /api/tournees` (récoltes VALIDEE uniquement, urgentes en tête), `GET /api/tournees/{id}`, `PATCH /api/tournees/{id}/avancement` (PLANIFIEE → EN_COURS → TERMINEE, quantités, statut du verger).
- **Notifications** : M1 écrit dans la collection `notifications` via l'interface `NotificationPublisher` (voir ci-dessous).

## Ajouts au contrat d'API (à valider avec les autres membres, cf. règle « Propriété »)
| Endpoint | Pourquoi |
|---|---|
| `GET /api/varietes`, `POST /api/varietes` (admin) | référentiel nécessaire au formulaire de verger |
| `GET /api/tournees` (paginé, `?statut=`) | liste des tournées (le chef d'équipe ne voit que les siennes) |
| `PATCH /api/tournees/{id}/annuler` | annuler une tournée PLANIFIEE, récoltes de nouveau VALIDEE |
| `GET /api/recoltes/{id}` | détail d'une récolte |
| `GET /api/utilisateurs/chefs-equipe` | le responsable de collecte choisit un chef (id, nom, prénom) |

## Points d'intégration
- **M2 → M1** : `RecolteService.creerUrgenteDepuisAlerte(alerteId, vergerId, quantiteEstimee, auteurId)` crée la récolte urgente (déjà VALIDEE, 409 si l'alerte a déjà été transformée). `VergerService.existe(id)` permet de vérifier un verger.
- **M1 → M2** : M1 appelle `NotificationPublisher.notifier(destinataireId, titre, message)`. L'implémentation par défaut (`MongoNotificationPublisher`) écrit `{destinataireId, titre, message, dateEnvoi, lu:false}` dans `notifications`. Quand M2 livre son `NotificationService`, fournir une implémentation de l'interface qui l'appelle.
- **M3/M4** : les noms de champs des collections `vergers`, `recoltes`, `tournees`, `utilisateurs` suivent exactement le cadrage.

## Compte administrateur initial
Créé au premier démarrage s'il n'existe aucun administrateur : `admin@oliveconnect.tn` / `Admin@12345`
(surcharge : `oliveconnect.bootstrap-admin.email` / `.password`). **À changer hors développement.**
Il crée ensuite les comptes du personnel (`POST /api/utilisateurs`) et les variétés.

## Tester
- `./mvnw test` : tests JUnit M1 (`m1_collectes/service/*`, `m1_collectes/controller/M1ControllerSecurityTest`).
- Postman : `docs/OliveConnect-M1.postman_collection.json` (lancer le dossier « 0. Connexions » en premier).
- Frontend : `cd frontend/m3 && npm install && npm run dev`, puis `/connexion`.

## Limites connues
- Pas de transactions multi-documents (MongoDB standalone) : les écritures de `TourneeService` sont ordonnées (tournée puis récoltes).
- `DevDataSeeder` (M4) crée des vergers avec des `agriculteurId` factices (`u-agri1`…) qui ne correspondent à aucun compte réel : le désactiver (`oliveconnect.seed.enabled=false`) une fois M1 utilisé.
- `DevTokenController` peut être retiré maintenant que `/api/auth/login` existe.
