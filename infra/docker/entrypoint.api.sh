#!/bin/sh
# Arranque del api en producción (BACK-07 tarea 10).
#
# 1) Aplica migraciones versionadas con el rol de migración (DDL).
# 2) Arranca Node con el rol de aplicación (solo DML).
#
# Si MIGRATION_DATABASE_URL no está definida se usa DATABASE_URL (entornos de
# una sola credencial, p. ej. staging). Las migraciones son idempotentes: si no
# hay pendientes, TypeORM no ejecuta nada.
set -eu

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  if [ -n "${MIGRATION_DATABASE_URL:-}" ]; then
    echo "[trekko] Aplicando migraciones con MIGRATION_DATABASE_URL..."
    DATABASE_URL="${MIGRATION_DATABASE_URL}" \
      node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
  else
    echo "[trekko] Aplicando migraciones con DATABASE_URL..."
    node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
  fi
else
  echo "[trekko] RUN_MIGRATIONS=false: se omite la migración."
fi

# `exec` reemplaza el shell para que tini reenvíe SIGTERM/SIGINT a Node.
exec node dist/main.js
