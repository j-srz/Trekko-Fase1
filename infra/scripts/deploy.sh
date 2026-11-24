#!/bin/sh
# Despliegue con rollback automático (BACK-07 tarea 4).
#
# Lo invoca .github/workflows/deploy.yml por SSH en el VPS:
#   deploy.sh ghcr.io/<owner>/<repo>/api:<sha>
#
# - Conserva la imagen anterior.
# - Levanta la nueva y espera el HEALTHCHECK del contenedor.
# - Si no llega a `healthy`, vuelve a la imagen anterior.
set -eu

IMAGEN="${1:?Uso: deploy.sh <imagen:tag>}"
RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$RAIZ/infra/docker/docker-compose.prod.yml}"
ESTADO_DIR="${ESTADO_DIR:-$RAIZ/.deploy}"
CONTENEDOR="${CONTENEDOR:-trekko-api-prod}"
ESPERA_SEGUNDOS="${ESPERA_SEGUNDOS:-180}"

mkdir -p "$ESTADO_DIR"

ANTERIOR="$(docker inspect --format '{{.Config.Image}}' "$CONTENEDOR" 2>/dev/null || true)"
if [ -n "$ANTERIOR" ]; then
  printf '%s\n' "$ANTERIOR" > "$ESTADO_DIR/imagen-anterior"
fi

esperar_salud() {
  limite=$((ESPERA_SEGUNDOS / 3))
  i=0
  while [ "$i" -lt "$limite" ]; do
    estado="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$CONTENEDOR" 2>/dev/null || echo desconocido)"
    if [ "$estado" = "healthy" ]; then
      return 0
    fi
    i=$((i + 1))
    sleep 3
  done
  return 1
}

echo "[trekko] Desplegando $IMAGEN ..."
export API_IMAGE="$IMAGEN"
docker compose -f "$COMPOSE_FILE" pull api || echo "[trekko] Aviso: no se pudo hacer pull (imagen local)."
docker compose -f "$COMPOSE_FILE" up -d --no-build api

if esperar_salud; then
  echo "[trekko] Despliegue correcto: $IMAGEN"
  exit 0
fi

echo "[trekko] La nueva imagen no llegó a healthy. Rollback..." >&2
if [ -n "$ANTERIOR" ]; then
  export API_IMAGE="$ANTERIOR"
  docker compose -f "$COMPOSE_FILE" up -d --no-build api || true
  esperar_salud || echo "[trekko] El rollback tampoco alcanzó healthy; requiere intervención." >&2
fi

exit 1
