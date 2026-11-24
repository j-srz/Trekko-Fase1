#!/bin/sh
# Verifica que el gate de auditoría de CI realmente falla ante una dependencia
# con vulnerabilidad HIGH (BACK-07 tarea 4 y criterio de aceptación).
#
# Crea un proyecto temporal con lodash@4.17.20 (CVE-2021-23337, high) y ejecuta
# el MISMO comando del CI: pnpm audit --prod --audit-level high.
# No se añade ninguna dependencia vulnerable al repositorio.
set -eu

RAIZ="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/trekko-audit.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT INT TERM

if command -v pnpm >/dev/null 2>&1; then
  PNPM="pnpm"
else
  PNPM="corepack pnpm"
fi

cat > "$TMP/package.json" <<'JSON'
{
  "name": "trekko-audit-fixture",
  "version": "0.0.0",
  "private": true,
  "dependencies": {
    "lodash": "4.17.20"
  }
}
JSON

cd "$TMP"
# shellcheck disable=SC2086
$PNPM install --lockfile-only --ignore-scripts >/dev/null 2>&1

echo "Ejecutando pnpm audit --prod --audit-level high contra lodash@4.17.20 ..."
set +e
# shellcheck disable=SC2086
$PNPM audit --prod --audit-level high > "$TMP/audit.txt" 2>&1
estado=$?
set -e

if [ "$estado" -eq 0 ]; then
  echo "FALLO: el gate NO detectó la vulnerabilidad high del fixture." >&2
  cat "$TMP/audit.txt" >&2
  exit 1
fi

echo "OK: el gate falla (exit $estado) con una dependencia high simulada."
grep -E "high|critical|lodash" "$TMP/audit.txt" || true
echo "Raíz del repositorio: $RAIZ"
