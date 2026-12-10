#!/usr/bin/env sh
# OLA-3-B1 — Genera los tiles de Valhalla desde el extracto de Aguascalientes.
#
# Requiere haber corrido descargar-extracto.sh (deja data/aguascalientes.osm.pbf).
# Genera data/valhalla.json, data/valhalla_tiles/ y data/valhalla_tiles.tar.
# El contenedor del servicio monta data/ en /data y lee esa misma config.
#
# Uso:
#   sh infra/valhalla/generar-tiles.sh
set -eu

DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DATA="${DATA_DIR:-$DIR/data}"
IMAGEN="${VALHALLA_IMAGEN:-ghcr.io/valhalla/valhalla:3.9.3}"
CONCURRENCIA="${VALHALLA_CONCURRENCIA:-2}"
PBF="$DATA/aguascalientes.osm.pbf"

command -v docker >/dev/null 2>&1 || {
  echo "ERROR: se necesita Docker." >&2
  exit 1
}
if [ ! -f "$PBF" ]; then
  echo "ERROR: falta $PBF. Corre primero descargar-extracto.sh." >&2
  exit 1
fi

# En Git Bash/MSYS, Docker recibe rutas Windows y no debe convertir /data.
if command -v cygpath >/dev/null 2>&1; then
  MSYS_NO_PATHCONV=1
  export MSYS_NO_PATHCONV
  DATA_DOCKER=$(cygpath -m "$DATA")
else
  DATA_DOCKER="$DATA"
fi

echo "== Configuración de Valhalla ($IMAGEN, concurrencia $CONCURRENCIA)"
inicio=$(date +%s)
docker run --rm -v "$DATA_DOCKER:/data" --entrypoint bash "$IMAGEN" -c "
  set -e
  # tile_extract se deja en el tar para que el servicio arranque más rápido.
  valhalla_build_config \
    --mjolnir-tile-dir /data/valhalla_tiles \
    --mjolnir-tile-extract /data/valhalla_tiles.tar \
    --mjolnir-concurrency $CONCURRENCIA \
    --logging-type std_err \
    > /data/valhalla.json
  rm -rf /data/valhalla_tiles /data/valhalla_tiles.tar
  valhalla_build_tiles -c /data/valhalla.json /data/aguascalientes.osm.pbf
  valhalla_build_extract -c /data/valhalla.json -O -v
  echo '== Tamaños'
  du -sh /data/valhalla_tiles /data/valhalla_tiles.tar
"
fin=$(date +%s)
echo "== Listo en $((fin - inicio)) s"
echo "   Reinicia el servicio: docker compose -f infra/docker/docker-compose.dev.yml restart valhalla"
