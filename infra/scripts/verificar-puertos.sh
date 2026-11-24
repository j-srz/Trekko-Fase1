#!/bin/sh
# Verificación de puertos del despliegue (BACK-07 criterio nmap).
#
# - En el contenedor Nginx deben escuchar 80 y 443 (3000 y 5432 cerrados).
# - En el host solo deben publicarse 22 (SSH del VPS), 80 y 443.
#
# Requiere Docker y la red/contenedor de docker-compose.prod.yml levantados.
set -eu

CONTENEDOR="${NGINX_CONT:-trekko-nginx-prod}"
RED="${RED:-trekko_interna}"

echo "== Puertos dentro del contenedor nginx (esperado 80,443) =="
docker run --rm --network "$RED" instrumentisto/nmap \
  -Pn -n -p22,80,443,3000,5432 "$CONTENEDOR"

echo
echo "== Puertos publicados en el host (esperado 22,80,443) =="
docker run --rm instrumentisto/nmap \
  -Pn -n -p22,80,443,3000,5432 host.docker.internal || true

echo
echo "Nota: en el VPS, 22/80/443 deben ser los únicos abiertos en el firewall."
echo "La BD y la API no publican puertos en docker-compose.prod.yml."
