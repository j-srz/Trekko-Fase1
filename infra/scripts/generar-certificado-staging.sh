#!/bin/sh
# Genera un certificado autofirmado para validar docker-compose.prod.yml en
# staging/local (BACK-07 tarea 3 y criterio de aceptación con TLS autofirmado).
#
# En producción real se usa Certbot (ver infra/README.md); este script NUNCA
# se ejecuta en el servidor real.
set -eu

DOMAIN="${DOMAIN:-localhost}"
RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
TLS_DIR="${TLS_DIR:-$RAIZ/infra/nginx/certs}"
DESTINO="$TLS_DIR/live/$DOMAIN"
DIAS="${DIAS:-30}"

mkdir -p "$DESTINO"

# Ruta del host lista para Docker. En Git Bash (Windows) se convierte a
# formato Windows y se desactiva la traducción de rutas de MSYS para que
# `/certs/...` siga siendo una ruta DENTRO del contenedor.
TLS_HOST="$TLS_DIR"
if command -v cygpath >/dev/null 2>&1; then
  TLS_HOST="$(cygpath -w "$TLS_DIR")"
fi

# Se usa un contenedor para no depender de OpenSSL en Windows/macOS.
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "$TLS_HOST:/certs" \
  alpine/openssl req \
  -x509 -nodes -newkey rsa:2048 \
  -days "$DIAS" \
  -keyout "/certs/live/$DOMAIN/privkey.pem" \
  -out "/certs/live/$DOMAIN/fullchain.pem" \
  -subj "/CN=$DOMAIN" \
  -addext "subjectAltName=DNS:$DOMAIN,DNS:localhost,IP:127.0.0.1"

chmod 600 "$DESTINO/privkey.pem" 2>/dev/null || true

echo "Certificado autofirmado generado en $DESTINO (válido $DIAS días)."
echo "Dominio: $DOMAIN — recuerda definir DOMAIN=$DOMAIN en infra/docker/.env"
