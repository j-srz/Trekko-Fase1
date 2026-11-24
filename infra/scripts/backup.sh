#!/bin/sh
# Respaldo cifrado de PostgreSQL (BACK-07 tarea 5).
#
# - `pg_dump --format=custom` (comprimido) del contenedor `db`.
# - Cifrado AES-256-CBC con PBKDF2 y una frase de paso fuera del repositorio.
# - Retención de 7 días (configurable) y suma SHA-256 para verificar copias.
#
# Programar en el cron del host (ver infra/README.md):
#   15 3 * * * BACKUP_PASSPHRASE_FILE=/etc/trekko/backup.pass \
#     sh /opt/trekko/infra/scripts/backup.sh >> /var/log/trekko-backup.log 2>&1
set -eu
umask 077

RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$RAIZ/infra/docker/docker-compose.prod.yml}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/trekko}"
RETENCION_DIAS="${RETENCION_DIAS:-7}"
POSTGRES_DB="${POSTGRES_DB:-trekko}"
POSTGRES_OWNER_USER="${POSTGRES_OWNER_USER:-trekko_owner}"

: "${BACKUP_PASSPHRASE_FILE:?Define BACKUP_PASSPHRASE_FILE (archivo de frase de paso, fuera del repo)}"
if [ ! -r "$BACKUP_PASSPHRASE_FILE" ]; then
  echo "No se puede leer BACKUP_PASSPHRASE_FILE: $BACKUP_PASSPHRASE_FILE" >&2
  exit 1
fi

# OpenSSL es un binario nativo: en Git Bash (Windows) necesita la ruta en
# formato Windows. En Linux/VPS no hay cygpath y se usa la ruta tal cual.
PASS_NATIVE="$BACKUP_PASSPHRASE_FILE"
if command -v cygpath >/dev/null 2>&1; then
  PASS_NATIVE="$(cygpath -w "$BACKUP_PASSPHRASE_FILE")"
fi

mkdir -p "$BACKUP_DIR"
MARCA="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVO="$BACKUP_DIR/trekko-$MARCA.dump.enc"

cifrar() {
  # $1 = archivo de salida; stdin = datos en claro (sin -out/-in para no
  # depender de la traducción de rutas de OpenSSL en Windows).
  if command -v openssl >/dev/null 2>&1; then
    openssl enc -aes-256-cbc -salt -pbkdf2 -iter 200000 \
      -pass "file:$PASS_NATIVE" > "$1"
  else
    # Fallback para estaciones sin OpenSSL (p. ej. Windows): contenedor.
    MSYS_NO_PATHCONV=1 docker run --rm -i \
      -v "$PASS_NATIVE:/run/backup.pass:ro" \
      alpine/openssl enc -aes-256-cbc -salt -pbkdf2 -iter 200000 \
      -pass "file:/run/backup.pass" > "$1"
  fi
}

echo "[trekko] Respaldando $POSTGRES_DB en $ARCHIVO ..."
docker compose -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U "$POSTGRES_OWNER_USER" -d "$POSTGRES_DB" \
  --format=custom --no-owner --no-privileges \
  | cifrar "$ARCHIVO"

if [ ! -s "$ARCHIVO" ]; then
  echo "El respaldo quedó vacío: $ARCHIVO" >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$ARCHIVO" > "$ARCHIVO.sha256"
fi

# Retención: borra copias (y sus sumas) más antiguas que N días.
find "$BACKUP_DIR" -type f -name 'trekko-*.dump.enc' -mtime +"$RETENCION_DIAS" -delete
find "$BACKUP_DIR" -type f -name 'trekko-*.dump.enc.sha256' -mtime +"$RETENCION_DIAS" -delete

echo "[trekko] Respaldo cifrado listo: $ARCHIVO ($(wc -c < "$ARCHIVO" | tr -d ' ') bytes)."
