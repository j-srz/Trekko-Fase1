#!/usr/bin/env sh
# OLA-3-B1 — Verifica Valhalla desde dentro de la red interna de Compose.
#
# No publica 8002: las peticiones salen de un contenedor efímero unido a la red
# y resuelven el alias `valhalla` (http://valhalla:8002). Por defecto usa la red
# de desarrollo (trekko_interna_dev); en el VPS: RED=trekko_interna.
#
# Uso:
#   sh infra/valhalla/verificar.sh
#   RED=trekko_interna sh infra/valhalla/verificar.sh
set -eu

DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DATA="${DATA_DIR:-$DIR/data}"
IMAGEN="${VALHALLA_IMAGEN:-ghcr.io/valhalla/valhalla:3.9.3}"
RED="${RED:-trekko_interna_dev}"

command -v docker >/dev/null 2>&1 || {
  echo "ERROR: se necesita Docker." >&2
  exit 1
}

# En Git Bash/MSYS, Docker recibe rutas Windows y no debe convertir /datos.
if command -v cygpath >/dev/null 2>&1; then
  MSYS_NO_PATHCONV=1
  export MSYS_NO_PATHCONV
  DATA_DOCKER=$(cygpath -m "$DATA")
  PRUEBAS_DOCKER=$(cygpath -m "$DIR/pruebas")
else
  DATA_DOCKER="$DATA"
  PRUEBAS_DOCKER="$DIR/pruebas"
fi

echo "== Red: $RED"
docker run --rm --network "$RED" \
  -v "$PRUEBAS_DOCKER:/pruebas:ro" \
  -v "$DATA_DOCKER:/datos" \
  --entrypoint bash "$IMAGEN" -c '
  set -e
  echo "== /status"
  curl -fsS http://valhalla:8002/status
  echo
  for perfil in auto pedestrian bicycle; do
    curl -fsS -H "Content-Type: application/json" \
      --data-binary "@/pruebas/route-$perfil.json" \
      http://valhalla:8002/route -o "/datos/ruta-$perfil.json"
  done
  curl -fsS -H "Content-Type: application/json" \
    --data-binary "@/pruebas/matriz-auto.json" \
    http://valhalla:8002/sources_to_targets -o /datos/matriz-auto.json
  echo "== Rutas y matriz"
  python3 /pruebas/resumen.py \
    /datos/ruta-auto.json \
    /datos/ruta-pedestrian.json \
    /datos/ruta-bicycle.json \
    /datos/matriz-auto.json
'
