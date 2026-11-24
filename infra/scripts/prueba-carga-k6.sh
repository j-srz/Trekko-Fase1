#!/usr/bin/env bash
# Prueba de carga k6 contra una BD temporal con 300 POIs (BACK-07 tarea 9).
#
# No toca trekko_dev: crea `trekko_k6`, aplica migraciones y seeds, importa 300
# POIs [K6] por la CLI real, levanta la imagen de producción en el puerto 3001
# y ejecuta k6 en Docker. Al terminar elimina contenedor y base de datos.
#
# Requisitos: Docker, curl, corepack/pnpm y apps/api/.env con ADMIN_SEED_*.
set -euo pipefail

RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
API_IMAGE="${API_IMAGE:-trekko-api:back07}"
K6_DB="${K6_DB:-trekko_k6}"
K6_PORT="${K6_PORT:-3001}"
DB_CONT="${DB_CONT:-trekko-db-dev}"
API_CONT="trekko-k6-api"
COMPOSE_DEV="$RAIZ/infra/docker/docker-compose.dev.yml"
PG_USER="${POSTGRES_USER:-postgres}"
PG_PASSWORD="${POSTGRES_PASSWORD:-trekko_dev_only}"
PG_HOST="${PG_HOST:-127.0.0.1}"
PG_PORT="${PG_PORT:-5432}"
BASE_URL_DESDE_CONTENEDOR="${BASE_URL_DESDE_CONTENEDOR:-http://host.docker.internal}"

if ! printf '%s' "$K6_DB" | grep -Eq '^[a-zA-Z0-9_]+$'; then
  echo "K6_DB solo admite letras, números y guion bajo." >&2
  exit 1
fi

CSV="$(mktemp "${TMPDIR:-/tmp}/trekko-k6.XXXXXX.csv")"
CREADA=0

limpiar() {
  docker rm -f "$API_CONT" >/dev/null 2>&1 || true
  if [ "$CREADA" = "1" ]; then
    docker exec "$DB_CONT" psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
      -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$K6_DB'" \
      >/dev/null 2>&1 || true
    docker exec "$DB_CONT" psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
      -c "DROP DATABASE IF EXISTS \"$K6_DB\"" >/dev/null 2>&1 || true
  fi
  rm -f "$CSV"
}
trap limpiar EXIT INT TERM

echo "[k6] Asegurando PostgreSQL de desarrollo ..."
docker compose -f "$COMPOSE_DEV" up -d db
for _ in $(seq 1 30); do
  if docker exec "$DB_CONT" pg_isready -U "$PG_USER" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "[k6] Recreando $K6_DB ..."
docker exec "$DB_CONT" psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$K6_DB'" >/dev/null
docker exec "$DB_CONT" psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS \"$K6_DB\"" >/dev/null
docker exec "$DB_CONT" psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "CREATE DATABASE \"$K6_DB\"" >/dev/null
CREADA=1

URL_BD="postgresql://${PG_USER}:${PG_PASSWORD}@${PG_HOST}:${PG_PORT}/${K6_DB}"

echo "[k6] Migrando y sembrando la BD temporal ..."
(cd "$RAIZ" && DATABASE_URL="$URL_BD" corepack pnpm --filter api db:migrate >/dev/null)
(cd "$RAIZ" && DATABASE_URL="$URL_BD" NODE_ENV=development corepack pnpm --filter api seed:dev >/dev/null)

echo "[k6] Generando 300 POIs [K6] ..."
{
  printf 'nombre,categoria_slug,municipio_clave,lat,lng,costo_promedio,duracion_visita_min,horario_json,telefono,whatsapp,direccion,descripcion\n'
  awk -v n=300 'BEGIN {
    for (i = 1; i <= n; i++) {
      lat = 21.8798 + ((i % 10) - 5) * 0.002;
      lng = -102.2960 + ((int(i / 10) % 10) - 5) * 0.002;
      printf "[K6] POI %03d,atractivo,aguascalientes,%.6f,%.6f,0,45,\"{}\",,,,POI sintetico de carga\n", i, lat, lng;
    }
  }'
} > "$CSV"

(cd "$RAIZ" && DATABASE_URL="$URL_BD" NODE_ENV=development \
  corepack pnpm --filter api cli:import-pois "$CSV" >/dev/null)

TOTAL_POIS="$(docker exec "$DB_CONT" psql -U "$PG_USER" -d "$K6_DB" -tAc 'SELECT count(*) FROM poi' | tr -d '[:space:]')"
TOTAL_K6="$(docker exec "$DB_CONT" psql -U "$PG_USER" -d "$K6_DB" -tAc "SELECT count(*) FROM poi WHERE nombre LIKE '[K6] %'" | tr -d '[:space:]')"
echo "[k6] POIs en la BD temporal: $TOTAL_POIS ($TOTAL_K6 [K6] + demo)"

echo "[k6] Levantando la imagen $API_IMAGE en 127.0.0.1:$K6_PORT ..."
RED="$(docker inspect "$DB_CONT" --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')"
docker rm -f "$API_CONT" >/dev/null 2>&1 || true
docker run -d --name "$API_CONT" --network "$RED" \
  -p "127.0.0.1:${K6_PORT}:3000" \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e RUN_MIGRATIONS=false \
  -e DATABASE_URL="postgresql://${PG_USER}:${PG_PASSWORD}@db:${PG_PORT}/${K6_DB}" \
  -e JWT_ACCESS_SECRET="k6-solo-prueba-de-carga-con-mas-de-32-caracteres" \
  -e CORS_ORIGINS="http://localhost" \
  -e THROTTLE_TTL=60000 \
  -e THROTTLE_LIMIT=100000 \
  -e LOGIN_THROTTLE_LIMIT=1000 \
  -e PASARELA=stub \
  "$API_IMAGE" >/dev/null

for _ in $(seq 1 40); do
  if curl -fsS "http://127.0.0.1:${K6_PORT}/health" >/dev/null 2>&1; then
    break
  fi
  sleep 2
done
curl -fsS "http://127.0.0.1:${K6_PORT}/health" >/dev/null

echo "[k6] Ejecutando k6 (50 VUs, 2 min, p95 < 1 s) ..."
docker run --rm -i \
  --add-host=host.docker.internal:host-gateway \
  -e BASE_URL="${BASE_URL_DESDE_CONTENEDOR}:${K6_PORT}" \
  -e K6_VUS="${K6_VUS:-50}" \
  -e K6_DURACION="${K6_DURACION:-2m}" \
  grafana/k6 run - < "$RAIZ/infra/k6/pois-cercanos.js"

echo "[k6] Prueba de carga terminada."
