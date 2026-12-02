<#
 Restaure la base depuis une archive du dossier backups/ (remplace les données actuelles !).
 Usage : .\scripts\restore.ps1 -File oliveconnect-20261201-020000.archive.gz
#>
param([Parameter(Mandatory = $true)][ValidatePattern('^[A-Za-z0-9._-]+\.archive\.gz$')][string]$File)
Set-Location (Join-Path $PSScriptRoot "..")
if (-not (Test-Path ".\backups\$File")) { Write-Error "Archive introuvable : backups\$File"; exit 1 }
$cmd = 'mongorestore --uri="$MONGO_URI" --archive=/backups/__FILE__ --gzip --drop'.Replace('__FILE__', $File)
docker compose run --rm --no-deps --entrypoint sh backup -c $cmd
