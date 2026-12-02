<#
 Test de charge avec k6 (conteneur Docker) : monte à 100 utilisateurs virtuels pendant 30 s.
 Avant : désactiver la limitation de débit pour ne pas mesurer les 429, dans deploy/.env :
   API_RATE=2000r/s   API_BURST=2000   CONN_LIMIT=1000     puis :  docker compose up -d nginx
 Après le test : remettre les valeurs d'origine (20r/s, 40, 200) et relancer  docker compose up -d nginx
 Usage : .\scripts\loadtest.ps1             (ou -BaseUrl https://host.docker.internal:8443)
#>
param([string]$BaseUrl = "https://host.docker.internal")
Set-Location (Join-Path $PSScriptRoot "..")
Get-Content .\loadtest\k6-map.js -Raw | docker run --rm -i -e BASE_URL=$BaseUrl grafana/k6 run -
