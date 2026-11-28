# M2 - Alertes et notifications (backend)

Package : `tn.oliveconnect.m2_alertes` (controller / service / repository / entity / dto / integration).

## Tester (Postman)
1. Lancer avec le profil dev : `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (le seeder M4 crée les vergers v1..v4).
2. Importer `OliveConnect-M2.postman_collection.json`, exécuter d'abord le dossier « 0. Tokens » (JWT dev), puis « Nominaux » et « Alternatifs ».
   - u-agri1 possède v1 et v4 ; u-agri2 possède v2 et v3 (ids du seeder).

## Intégration avec M1 (non livré)
- `integration/MongoVergerReader` lit la collection `vergers` (même principe que `MongoTourneeReader` de M4) : remplacer par un appel à `VergerService` quand M1 le livre.
- `integration/MongoRecolteUrgenteCreator` insère TEMPORAIREMENT une récolte urgente dans `recoltes` : remplacer par `RecolteService` de M1.
- M1 appelle `NotificationService.envoyer(destinataireId, titre, message)` lors de la planification d'une tournée.

## Notes de contrat
- `POST /api/alertes/{id}/transformer-en-recolte` (contrat) ; `PATCH` aussi accepté car `frontend/m3/src/api/m2.ts` l'appelle en PATCH.
- `rayon` de `/api/alertes/proches` en kilomètres.
- Transformation autorisée uniquement pour une alerte `MATURITE` non résolue ; l'alerte passe alors à `RESOLUE`.

## Données de démonstration (profil dev)
`seed/M2DevDataSeeder` crée 4 alertes (a1 NOUVELLE pluie, a2 NOUVELLE maturité v3, a3 PRISE_EN_CHARGE, a4 RESOLUE)
et 4 notifications (u-agri1, u-agri2, u-collecte) si les collections sont vides. Pour repartir de zéro :
`mongosh oliveconnect --eval 'db.alertes.drop(); db.notifications.drop()'`.

## Accès simultanés
`Alerte` porte un `@Version` (verrou optimiste) : si deux responsables traitent la même alerte en même temps, le second reçoit 409.
En cas d'échec de la création de la récolte par M1, l'alerte est remise dans son état précédent.
