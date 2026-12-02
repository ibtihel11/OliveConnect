#!/bin/sh
# Sauvegarde automatique MongoDB : une archive compressée par exécution, rotation par ancienneté.
INTERVAL="${BACKUP_INTERVAL_SECONDS:-86400}"
KEEP_DAYS="${BACKUP_RETENTION_DAYS:-7}"
mkdir -p /backups
echo "[backup] démarrage : toutes les ${INTERVAL}s, conservation ${KEEP_DAYS} jour(s)"
while true; do
  TS="$(date +%Y%m%d-%H%M%S)"
  OUT="/backups/oliveconnect-${TS}.archive.gz"
  if mongodump --uri="$MONGO_URI" --archive="$OUT" --gzip --quiet; then
    echo "[backup] OK ${OUT} ($(du -h "$OUT" | cut -f1))"
  else
    echo "[backup] ECHEC de la sauvegarde ${TS}" >&2
    rm -f "$OUT"
  fi
  find /backups -name 'oliveconnect-*.archive.gz' -mtime +"$KEEP_DAYS" -print -delete | sed 's/^/[backup] supprimé (ancien) : /'
  sleep "$INTERVAL"
done
