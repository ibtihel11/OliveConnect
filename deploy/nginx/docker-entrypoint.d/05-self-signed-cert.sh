#!/bin/sh
# Génère un certificat TLS auto-signé au premier démarrage (conservé dans le volume "certs").
# Pour un vrai domaine public : remplacer server.crt / server.key (ex. Let's Encrypt).
set -e
CERT_DIR=/etc/nginx/certs
HOST="${PUBLIC_HOST:-localhost}"
mkdir -p "$CERT_DIR"
if [ ! -f "$CERT_DIR/server.crt" ] || [ ! -f "$CERT_DIR/server.key" ]; then
  echo "[cert] Génération d'un certificat auto-signé pour ${HOST} (valable 365 jours)"
  openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
    -keyout "$CERT_DIR/server.key" -out "$CERT_DIR/server.crt" \
    -subj "/C=TN/O=OliveConnect/CN=${HOST}" \
    -addext "subjectAltName=DNS:${HOST},DNS:localhost,IP:127.0.0.1"
  chmod 600 "$CERT_DIR/server.key"
else
  echo "[cert] Certificat existant conservé"
fi
