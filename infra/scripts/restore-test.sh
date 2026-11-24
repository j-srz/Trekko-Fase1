#!/bin/sh
# Restaura el respaldo cifrado más reciente en una BD temporal y verifica
# conteos contra la BD de origen (BACK-07 tarea 5).
#
# Programar mensualmente en el cron del host (ver infra/README.md):
#   30 4 1 * * BACKUP_PASSPHRASE_FILE=/etc/trekko/backup.pass \
#     sh /opt/trekko/infra/scripts/restore-test.sh >> /var/log/trekko-restore.log 2>&1
set -eu
umask 077

RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$RAIZ/infra/docker/docker-compose.prod.yml}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/trekko}"
POSTGRES_DB="${POSTGRES_DB:-trekko}"
POSTGRES_OWNER_USER="${POSTGRES_OWNER_USER:-trekko_owner}"

: "${BACKUP_PASSPHRASE_FILE:?Define BACKUP_PASSPHRASE_FILE}"
if [ ! -r "$BACKUP_PASSPHRASE_FILE" ]; then
  echo "No se puede leer BACKUP_PASSPHRASE_FILE: $BACKUP_PASSPHRASE_FILE" >&2
  exit 1
fi

PASS_NATIVE="$BACKUP_PASSPHRASE_FILE"
if command -v cygpath >/dev/null 2>&1; then
  PASS_NATIVE="$(cygpath -w "$BACKUP_PASSPHRASE_FILE")"
fi

ULTIMO="$(ls -1t "$BACKUP_DIR"/trekko-*.dump.enc 2>/dev/null | head -n 1 || true)"
if [ -z "$ULTIMO" ]; then
  echo "No hay respaldos en $BACKUP_DIR" >&2
  exit 1
fi

DESCIFRADO="$(mktemp "${TMPDIR:-/tmp}/trekko-restore.XXXXXX")"
DB_PRUEBA="trekko_restore_$(date -u +%Y%m%d%H%M%S)"

limpiar() {
  docker compose -f "$COMPOSE_FILE" exec -T db \
    dropdb --if-exists -U "$POSTGRES_OWNER_USER" "$DB_PRUEBA" >/dev/null 2>&1 || true
  rm -f "$DESCIFRADO"
}
trap limpiar EXIT INT TERM

descifrar() {
  # $1 = archivo de entrada; stdout = datos en claro (stdin/stdout evita los
  # problemas de rutas de OpenSSL nativo en Windows).
  if command -v openssl >/dev/null 2>&1; then
    openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
      -pass "file:$PASS_NATIVE" < "$1"
  else
    MSYS_NO_PATHCONV=1 docker run --rm -i \
      -v "$PASS_NATIVE:/run/backup.pass:ro" \
      alpine/openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
      -pass "file:/run/backup.pass" < "$1"
  fi
}

echo "[trekko] Restaurando $ULTIMO en $DB_PRUEBA ..."
descifrar "$ULTIMO" > "$DESCIFRADO"

docker compose -f "$COMPOSE_FILE" exec -T db \
  createdb -U "$POSTGRES_OWNER_USER" "$DB_PRUEBA"

docker compose -f "$COMPOSE_FILE" exec -T db \
  pg_restore -U "$POSTGRES_OWNER_USER" -d "$DB_PRUEBA" \
  --no-owner --no-privileges --exit-on-error < "$DESCIFRADO"

consulta() {
  # $1 = base de datos; $2 = SQL.
  docker compose -f "$COMPOSE_FILE" exec -T db \
    psql -U "$POSTGRES_OWNER_USER" -d "$1" -tAc "$2" | tr -d '[:space:]'
}

verificar_igual() {
  # $1 = tabla; compara origen y restauración.
  origen="$(consulta "$POSTGRES_DB" "SELECT count(*) FROM $1")"
  copia="$(consulta "$DB_PRUEBA" "SELECT count(*) FROM $1")"
  if [ "$origen" != "$copia" ]; then
    echo "DIFERENCIA en $1: origen=$origen restaurado=$copia" >&2
    return 1
  fi
  echo "  $1: $copia fila(s) OK"
}

echo "[trekko] Verificando restauración ..."
postgis="$(consulta "$DB_PRUEBA" "SELECT postgis_version()")"
[ -n "$postgis" ] || { echo "PostGIS no responde en la BD restaurada" >&2; exit 1; }
echo "  PostGIS: $postgis"

fallo=0
for tabla in migrations municipio categoria usuario poi negocio suscripcion; do
  verificar_igual "$tabla" || fallo=1
done

if [ "$fallo" -ne 0 ]; then
  echo "Restauración con diferencias; revisar el respaldo." >&2
  exit 1
fi

echo "[trekko] Restauración verificada con éxito ($ULTIMO)."
