<# Sauvegarde immédiate de la base (en plus de la sauvegarde automatique). #>
Set-Location (Join-Path $PSScriptRoot "..")
docker compose run --rm --no-deps --entrypoint sh backup -c 'mongodump --uri="$MONGO_URI" --archive=/backups/manual-$(date +%Y%m%d-%H%M%S).archive.gz --gzip --quiet && ls -lh /backups | tail -n 3'
