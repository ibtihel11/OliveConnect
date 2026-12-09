# Déploiement d'OliveConnect (Docker + Nginx)

Déploiement local complet : **frontend React + API Spring Boot + MongoDB**, derrière un **reverse proxy Nginx**.
Une seule commande lance l'ensemble. Ce dossier contient toutes les configurations demandées pour le rapport
d'« Administration et sécurité des serveurs Web ».

```powershell
docker compose up -d --build
```

## 1. Architecture

```
 Navigateur ──HTTPS 443──▶ ┌────────────────────────── Nginx (seul port publié : 80 / 443) ──────────────────────────┐
        (HTTP 80 ─301─▶    │  TLS, HTTP/2, gzip, limitation de débit, en-têtes de sécurité, cache                     │
         HTTPS)            │  /            → fichiers du frontend React (build Vite)                                  │
                           │  /api/*       → proxy vers le backend (réseau interne "edge")                            │
                           └───────────────────────────────┬──────────────────────────────────────────────────────────┘
                                                           ▼
                                      Backend Spring Boot :8087 (non publié, utilisateur non-root)
                                                           ▼  réseau "data" (internal : sans accès extérieur)
                                      MongoDB 7 (authentification, utilisateur à droits limités)   ◀── Service "backup"
                                                                                                        (mongodump + rotation)
```

| Conteneur | Rôle | Exposé à l'hôte |
|---|---|---|
| `nginx` | Reverse proxy, TLS, fichiers statiques, cache, limitation de débit | **80, 443** |
| `backend` | API Spring Boot (M1, M2, M3, M4) | aucun |
| `mongo` | Base de données | aucun |
| `backup` | Sauvegarde automatique (archive compressée + rotation) | aucun |

Le frontend est compilé dans l'image Nginx (étape `node` du Dockerfile) et appelle l'API **sur la même origine** : pas de CORS en production.

## 2. Prérequis

- Docker Desktop (Windows) démarré, PowerShell 7.
- Ports **80 et 443** libres (sinon : `HTTP_PORT=8080` / `HTTPS_PORT=8443` et `PUBLIC_URL=https://localhost:8443` dans `.env`).
- **Arrêter** l'application et MongoDB lancés en local pour les tests (le port 8087 doit être libre/fermé pour la vérification).
## 4. Commandes utiles

```powershell
docker compose logs -f nginx backend          # logs en direct
docker compose restart nginx                  # après un rebuild du backend (nouvelle adresse IP interne)
docker compose up -d --build backend          # reconstruire seulement l'API (puis restart nginx)
docker compose down                           # arrêter (les données sont conservées)
docker compose down -v                        # tout supprimer, données comprises
.\scripts\status.ps1                          # supervision
.\scripts\verify.ps1                          # preuves sécurité / performance
.\scripts\backup-now.ps1                      # sauvegarde immédiate
.\scripts\restore.ps1 -File <archive>         # restauration
.\scripts\loadtest.ps1                        # test de charge (100 utilisateurs)
```

## 5. Mesures de sécurité (exigence : au moins 3)

| # | Mesure | Où | Justification |
|---|---|---|---|
| S1 | **Chiffrement TLS 1.2/1.3** + **redirection HTTP→HTTPS (301)** + HSTS | `templates/default.conf.template` (serveurs 80 et 443), `snippets/security-headers.conf` | Empêche l'écoute des mots de passe et des jetons JWT sur le réseau ; supprime les protocoles et suites obsolètes. Certificat auto-signé généré au démarrage (`05-self-signed-cert.sh`). |
| S2 | **Limitation de débit** : 5 req/min sur `/api/auth/` (burst 5), 20 req/s sur l'API, 200 connexions/IP | zones `auth_zone`, `api_zone`, `conn_zone` | Freine la force brute sur le login, le scraping et les dénis de service applicatifs ; réponse **429**. |
| S3 | **Masquage de la signature** : `server_tokens off`, `X-Powered-By` supprimé | `nginx.conf`, `proxy-api.conf` | Ne révèle ni la version de Nginx ni la technologie du backend. |
| S4 | **En-têtes de sécurité** : CSP, X-Frame-Options DENY, X-Content-Type-Options, Referrer-Policy, Permissions-Policy | `snippets/security-headers.conf` | Limite XSS, clickjacking et détection de type MIME. |
| S5 | **Restriction d'accès aux fichiers et endpoints sensibles** : dotfiles (`.env`, `.git`), extensions `.yml .log .key …`, `/actuator/*` (sauf `/health`), `/api/dev/*` → 404 | blocs `location` du template | Réduit la surface d'attaque (métriques, variables d'environnement, jeton de test). |
| S6 | **Isolation réseau** : seuls les ports 80/443 sont publiés ; MongoDB sur un réseau `internal` ; backend sans port publié ; MongoDB avec authentification et utilisateur limité à sa base ; backend en utilisateur non-root | `docker-compose.yml`, `mongo/init/` | Aucun accès direct à la base ou à l'API sans passer par Nginx. |
| S7 | **Durcissement du protocole** : méthodes HTTP limitées (TRACE/CONNECT → 405), délais courts anti-Slowloris, taille de corps limitée (10 Mo) | `nginx.conf`, template | Réduit les attaques sur les connexions lentes et les requêtes anormales. |

## 6. Mesures de performance (exigence : au moins 3)

| # | Mesure | Où | Effet |
|---|---|---|---|
| P1 | **Compression gzip** (JS, CSS, JSON, SVG) | `nginx.conf` | Réduit fortement la taille transférée. |
| P2 | **Cache navigateur** : `/assets/*` 1 an + `immutable` (fichiers à empreinte), images 30 jours, `index.html` toujours revalidé | template | Pages suivantes sans retéléchargement. |
| P3 | **Cache Nginx de la carte publique** (30 s, `proxy_cache`, verrou anti-ruée, réponse périmée en cas d'erreur) ; en-tête `X-Cache-Status` | template | La carte (la plus demandée) ne sollicite l'API et MongoDB qu'une fois par 30 s. |
| P4 | **HTTP/2** | `http2 on;` | Multiplexage des requêtes sur une connexion. |
| P5 | **Connexions persistantes** vers le backend (`keepalive 32`) et `sendfile` / `tcp_nopush` | template, `nginx.conf` | Moins de poignées de main TCP, envoi de fichiers optimisé. |

## 7. Supervision et sauvegarde

- **Disponibilité** : `healthcheck` de chaque conteneur (`docker compose ps`), `/actuator/health` (public via Nginx), redémarrage automatique (`restart: unless-stopped`).
- **Ressources** : `docker stats` (CPU, mémoire, réseau), limite mémoire du backend (768 Mo), `stub_status` Nginx (connexions, requêtes).
- **Logs** : journaux Nginx détaillés (durée, état du cache, limitation de débit), rotation Docker (3 × 10 Mo par conteneur).
- **Cache** : compteurs HIT/MISS/EXPIRED dans les logs et en-tête `X-Cache-Status`.
- Tout est résumé par `.\scripts\status.ps1`.
- **Sauvegarde automatique** : le service `backup` exécute `mongodump` (archive compressée) au démarrage puis toutes les 24 h dans `deploy/backups/`, et supprime celles de plus de 7 jours (`.env`).
  Restauration testée avec `restore.ps1` (voir la section 8).

## 8. Preuves à joindre au rapport

| Preuve | Commande | Capture |
|---|---|---|
| Architecture et conteneurs sains | `docker compose ps` | tous « healthy » |
| Redirection, TLS, en-têtes, signature masquée, fichiers bloqués, 429, gzip, cache, HTTP/2 | `.\scripts\verify.ps1` | tableau PASS/FAIL |
| Cache Nginx | `curl.exe -skI https://localhost/api/public/carte` deux fois | `X-Cache-Status: MISS` puis `HIT` |
| Certificat et HTTPS | cadenas du navigateur → certificat | page https://localhost |
| Limitation de débit | extrait du log : `docker compose logs nginx \| Select-String " 429 "` | lignes 429 |
| Supervision | `.\scripts\status.ps1` | sortie complète |
| Sauvegarde / restauration | `.\scripts\backup-now.ps1`, `dir backups`, `.\scripts\restore.ps1 -File <archive>` | fichiers et message de succès |
| Charge | `.\scripts\loadtest.ps1` (voir l'en-tête du script pour désactiver temporairement la limitation) | résumé k6 : seuils `✓` |
| Isolation | `docker compose ps` (seuls 80/443 publiés) et `Test-NetConnection localhost -Port 27017` | MongoDB non joignable |

## 9. Dépannage

| Symptôme | Cause probable | Action |
|---|---|---|
| `port is already allocated` | port 80/443 déjà utilisé (IIS, Skype…) | changer `HTTP_PORT` / `HTTPS_PORT` et `PUBLIC_URL` dans `.env` |
| 502 Bad Gateway après un rebuild du backend | Nginx garde l'ancienne adresse IP | `docker compose restart nginx` |
| Le backend reste « unhealthy » | MongoDB ou variables incorrectes | `docker compose logs backend` ; vérifier `SPRING_MONGODB_URI` et les mots de passe |
| Erreur d'authentification MongoDB | mot de passe changé après la première création du volume | `docker compose down -v` puis relancer (les données sont supprimées) |
| `bad interpreter` ou `\r` dans les scripts | fins de ligne Windows (CRLF) | garder le fichier `deploy/.gitattributes` ; refaire un checkout |
| Pages blanches, erreurs CSP dans la console (F12) | ressource externe non autorisée | ajouter le domaine dans `snippets/security-headers.conf`, puis `docker compose up -d --build nginx` |
| Trop de réponses 429 pendant vos tests | limitation de débit active | augmenter `API_RATE` / `API_BURST` dans `.env`, `docker compose up -d nginx` |
| Navigateur force HTTPS sur d'autres projets `localhost` | HSTS | valeur courte (5 min) ; attendre ou vider les données du site |

## 10. Limites connues

- Certificat **auto-signé** (local) : pour un domaine public, utiliser Let's Encrypt ou un certificat fourni.
- HSTS volontairement court (`max-age=300`) ; à porter à un an en production.
- Pas de répartition de charge ni de haute disponibilité (un seul exemplaire de chaque service).
- Les sauvegardes sont stockées sur la même machine : en production, les copier ailleurs.

## Azure deployment (ACI)

Live URL: https://oliveconnect-ibtihel.switzerlandnorth.azurecontainer.io
(self-signed certificate: accept the browser warning)

Resource group: `oliveconnect-rg`, container group: `oliveconnect`

### Save money: stop when not in use
```powershell
az container stop  -g oliveconnect-rg -n oliveconnect
az container start -g oliveconnect-rg -n oliveconnect   # wait 1-2 min
```
Check: `curl -sk https://oliveconnect-ibtihel.switzerlandnorth.azurecontainer.io/actuator/health`

Mongo uses `emptyDir`: data is reset on every stop/start or redeploy
(demo profile reseeds sample data).

### CI/CD
Push to `main` runs GitHub Actions: build, push images to Docker Hub
(tag = commit SHA), then redeploy to ACI. A push also restarts the group,
so stop it afterwards if you don't need it running.
Manual run: GitHub > Actions > CI/CD > Run workflow.

### Required GitHub secrets
AZURE_CREDENTIALS, DOCKERHUB_USERNAME, DOCKERHUB_TOKEN,
MONGO_ROOT_PW, MONGO_APP_PW, JWT_SECRET