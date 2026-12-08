# OliveConnect · Frontend

Application React + TypeScript + Vite commune aux quatre modules (M1 collectes, M2 alertes, M3 ressources, M4 carte et pressoir), reliée à l'API Spring Boot.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:5173
```

Le backend doit tourner (Spring Boot + MongoDB). L'URL de l'API se règle dans `.env` :

```
VITE_API_BASE_URL=http://localhost:8099
```

Redémarrez `npm run dev` après toute modification de `.env`.
Les comptes de connexion sont décrits dans `GUIDE-UTILISATEURS.md` (script `creer-comptes.js` pour les créer en base).

## Vérifier

```bash
npx tsc --noEmit   # types
npm run build      # build de production
```

## Structure

| Dossier | Contenu |
|---|---|
| `src/app` | Routes protégées par rôle |
| `src/auth` | Session JWT, redirection par rôle, routes protégées |
| `src/api` | Client HTTP, types et services par module (`m1.ts` à `m4.ts`) |
| `src/components` | Menu, en-tête, composants communs |
| `src/features/home` | Page d'accueil visiteur |
| `src/features/auth` | Connexion et inscription |
| `src/features/m1` | Vergers, récoltes, tournées, comptes et variétés |
| `src/features/m2` | Alertes, notifications, cloche |
| `src/features/m3` | Ressources, disponibilités, affectations, calendrier, stocks, import |
| `src/features/m4` | Carte, indicateurs, pressoir et réceptions |
| `src/features/help` | Aide contextuelle et visite guidée |

## Qui voit quoi

| Rôle | Page d'accueil | Écrans |
|---|---|---|
| Visiteur | Accueil public | Carte publique |
| Agriculteur | Vergers | Vergers, récoltes, alertes, notifications, carte |
| Responsable de collecte | Récoltes | Récoltes, tournées, alertes, disponibilités, affectations, indicateurs |
| Chef d'équipe | Tournées | Tournées, récoltes, alertes (lecture), notifications |
| Responsable logistique | Ouvriers | Ressources, disponibilités, affectations, calendrier, stocks, import |
| Responsable du pressoir | Pressoir | Pressoir, réceptions |
| Administrateur | Comptes | Comptes, variétés, indicateurs |

Le rôle lu dans le JWT sert uniquement à adapter les menus : chaque appel reste validé par Spring Security.

## Notifications

Le front n'indique jamais le destinataire : `GET /api/notifications` renvoie uniquement les notifications de l'utilisateur identifié par le JWT. La cloche interroge le serveur toutes les 15 secondes et un bandeau signale toute nouvelle notification.
