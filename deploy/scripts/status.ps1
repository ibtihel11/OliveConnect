<# Supervision : disponibilité, ressources, logs, cache, sauvegardes. Usage : .\scripts\status.ps1 #>
Set-Location (Join-Path $PSScriptRoot "..")

Write-Host "`n=== 1. Disponibilité des conteneurs (health) ===" -ForegroundColor Cyan
docker compose ps

Write-Host "`n=== 2. Ressources (CPU, mémoire, réseau) ===" -ForegroundColor Cyan
docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"

Write-Host "`n=== 3. Santé de l'API (Spring Boot Actuator) ===" -ForegroundColor Cyan
docker compose exec -T backend wget -qO- http://127.0.0.1:8087/actuator/health
Write-Host ""

Write-Host "`n=== 4. Statistiques Nginx ===" -ForegroundColor Cyan
docker compose exec -T nginx wget -qO- http://127.0.0.1:8081/nginx_status

Write-Host "`n=== 5. Cache et limitation de débit (2000 dernières lignes de log) ===" -ForegroundColor Cyan
$log = docker compose logs --no-log-prefix --tail 2000 nginx
foreach ($s in @("HIT", "MISS", "EXPIRED", "STALE", "BYPASS")) {
  "{0,-8} {1}" -f "cache=$s", @($log | Select-String "cache=$s ").Count
}
"{0,-8} {1}" -f "429", @($log | Select-String '" 429 ').Count
"{0,-8} {1}" -f "5xx", @($log | Select-String '" 5\d\d ').Count

Write-Host "`n=== 6. Dernières erreurs de l'API ===" -ForegroundColor Cyan
docker compose logs --no-log-prefix --tail 500 backend | Select-String " ERROR | WARN " | Select-Object -Last 10 | ForEach-Object { $_.Line }

Write-Host "`n=== 7. Sauvegardes ===" -ForegroundColor Cyan
Get-ChildItem .\backups -Filter "*.archive.gz" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object Name, @{n = "Taille(Ko)"; e = { [math]::Round($_.Length / 1KB, 1) } }, LastWriteTime | Format-Table -AutoSize
