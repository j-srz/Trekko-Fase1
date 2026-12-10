#!/usr/bin/env sh
# OLA-3-B1 — Descarga el extracto OSM de México y lo recorta a Aguascalientes.
#
# Fuente: Geofabrik (north-america/mexico-latest.osm.pbf), verificada con el
# MD5 que publica Geofabrik. El recorte usa el bbox oficial de Aguascalientes
# (INEGI, B0105-01) más un buffer para no cortar calles en el borde.
#
# Estrategia de recorte: `simple`. Con `complete_ways`/`smart`, osmium indexa
# todos los nodos de México y agota los ~3.7 GB de la VM de Docker Desktop en
# este equipo. `simple` basta porque el buffer deja el borde fuera del estado
# y las rutas del piloto son interiores. Ver infra/README.md.
#
# Uso:
#   sh infra/valhalla/descargar-extracto.sh
#   VERSION_RED=osm-2026-12-10 sh infra/valhalla/descargar-extracto.sh
set -eu

DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DATA="${DATA_DIR:-$DIR/data}"
FUENTE_URL="${FUENTE_URL:-https://download.geofabrik.de/north-america/mexico-latest.osm.pbf}"
FUENTE_MD5_URL="${FUENTE_MD5_URL:-$FUENTE_URL.md5}"
VERSION_RED="${VERSION_RED:-osm-$(date -u +%Y-%m-%d)}"
IMAGEN_OSMIUM="${IMAGEN_OSMIUM:-debian:bookworm-slim}"
BUFFER_DEG="${BUFFER_DEG:-0.05}"

# Extensión oficial de Aguascalientes (INEGI). No sustituir por coordenadas
# "razonables": son los POI_BBOX_* documentados en infra/docker/.env.
MIN_LAT="${POI_BBOX_MIN_LAT:-21.622266}"
MIN_LNG="${POI_BBOX_MIN_LNG:--102.874177}"
MAX_LAT="${POI_BBOX_MAX_LAT:-22.45959}"
MAX_LNG="${POI_BBOX_MAX_LNG:--101.835289}"

command -v awk >/dev/null 2>&1 || {
  echo "ERROR: se necesita awk para calcular el buffer del bbox." >&2
  exit 1
}
command -v docker >/dev/null 2>&1 || {
  echo "ERROR: se necesita Docker (osmium corre en un contenedor)." >&2
  exit 1
}
command -v sha256sum >/dev/null 2>&1 || {
  echo "ERROR: se necesita sha256sum (Git Bash/Linux lo incluyen)." >&2
  exit 1
}

# En Git Bash/MSYS, Docker recibe rutas Windows y no debe convertir /datos.
if command -v cygpath >/dev/null 2>&1; then
  MSYS_NO_PATHCONV=1
  export MSYS_NO_PATHCONV
  DATA_DOCKER=$(cygpath -m "$DATA")
else
  DATA_DOCKER="$DATA"
fi

buf_min_lat=$(awk -v v="$MIN_LAT" -v b="$BUFFER_DEG" 'BEGIN { printf "%.6f", v - b }')
buf_min_lng=$(awk -v v="$MIN_LNG" -v b="$BUFFER_DEG" 'BEGIN { printf "%.6f", v - b }')
buf_max_lat=$(awk -v v="$MAX_LAT" -v b="$BUFFER_DEG" 'BEGIN { printf "%.6f", v + b }')
buf_max_lng=$(awk -v v="$MAX_LNG" -v b="$BUFFER_DEG" 'BEGIN { printf "%.6f", v + b }')

# osmium usa left,bottom,right,top = min_lng,min_lat,max_lng,max_lat.
BBOX="$buf_min_lng,$buf_min_lat,$buf_max_lng,$buf_max_lat"

mkdir -p "$DATA"
FUENTE="$DATA/mexico-latest.osm.pbf"
EXTRACTO="$DATA/aguascalientes.osm.pbf"

echo "== Fuente: $FUENTE_URL"
if [ ! -f "$FUENTE" ]; then
  curl -fL --retry 3 -o "$FUENTE" "$FUENTE_URL"
fi

echo "== Verificando MD5 de Geofabrik"
md5_esperado=$(curl -fsSL "$FUENTE_MD5_URL" | awk '{ print $1 }')
md5_real=$(md5sum "$FUENTE" | awk '{ print $1 }')
if [ "$md5_esperado" != "$md5_real" ]; then
  echo "ERROR: MD5 no coincide (esperado $md5_esperado, real $md5_real)." >&2
  echo "El archivo latest pudo cambiar durante la descarga; bórralo y reintenta." >&2
  exit 1
fi
last_modified=$(curl -fsSIL "$FUENTE_URL" | tr -d '\r' | awk -F': ' 'tolower($1) == "last-modified" { print $2; exit }')

echo "== Recortando al bbox oficial + buffer ${BUFFER_DEG}° ($BBOX)"
docker run --rm -m 2g -v "$DATA_DOCKER:/datos" "$IMAGEN_OSMIUM" sh -c "
  set -e
  apt-get update -qq
  apt-get install -y -qq --no-install-recommends osmium-tool >/dev/null 2>&1
  osmium extract --overwrite --strategy simple --bbox '$BBOX' \
    /datos/mexico-latest.osm.pbf -o /datos/aguascalientes.osm.pbf
  osmium fileinfo -e /datos/aguascalientes.osm.pbf > /datos/aguascalientes.fileinfo.txt
"

sha_fuente=$(sha256sum "$FUENTE" | awk '{ print $1 }')
sha_extracto=$(sha256sum "$EXTRACTO" | awk '{ print $1 }')
bytes_fuente=$(wc -c < "$FUENTE" | tr -d ' ')
bytes_extracto=$(wc -c < "$EXTRACTO" | tr -d ' ')
info="$DATA/aguascalientes.fileinfo.txt"
datos_hasta=$(awk -F': ' '/^ *Last: /{ print $2; exit }' "$info")
nodos=$(awk -F': ' '/Number of nodes:/{ gsub(/ /, "", $2); print $2; exit }' "$info")
vias=$(awk -F': ' '/Number of ways:/{ gsub(/ /, "", $2); print $2; exit }' "$info")
relaciones=$(awk -F': ' '/Number of relations:/{ gsub(/ /, "", $2); print $2; exit }' "$info")

cat > "$DIR/extracto.json" <<JSON
{
  "version_red": "$VERSION_RED",
  "fuente": {
    "proveedor": "Geofabrik",
    "url": "$FUENTE_URL",
    "md5_geofabrik": "$md5_esperado",
    "last_modified": "$last_modified",
    "verificado_en": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "tamano_bytes": $bytes_fuente,
    "sha256": "$sha_fuente"
  },
  "extracto": {
    "archivo": "aguascalientes.osm.pbf",
    "metodo": "osmium extract --strategy simple --bbox $BBOX",
    "buffer_grados": $BUFFER_DEG,
    "bbox_solicitado": {
      "min_lat": $buf_min_lat,
      "min_lng": $buf_min_lng,
      "max_lat": $buf_max_lat,
      "max_lng": $buf_max_lng
    },
    "bbox_oficial_sin_buffer": {
      "min_lat": $MIN_LAT,
      "min_lng": $MIN_LNG,
      "max_lat": $MAX_LAT,
      "max_lng": $MAX_LNG
    },
    "tamano_bytes": $bytes_extracto,
    "sha256": "$sha_extracto",
    "datos_hasta": "$datos_hasta",
    "nodos": $nodos,
    "vias": $vias,
    "relaciones": $relaciones
  },
  "valhalla": {
    "imagen": "ghcr.io/valhalla/valhalla:3.9.3",
    "perfiles": ["auto", "pedestrian", "bicycle"]
  },
  "licencia": "OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)"
}
JSON

echo "== Listo"
echo "   $EXTRACTO ($bytes_extracto bytes)"
echo "   sha256=$sha_extracto"
echo "   version_red=$VERSION_RED"
echo "   metadata=$DIR/extracto.json"
