# syntax=docker/dockerfile:1.7
#
# Imagen multi-etapa del api de Trekko (BACK-07 tarea 1).
# - build: instala el workspace, compila @trekko/contracts, @trekko/itinerario-core y el api.
# - prod-deps: instala SOLO dependencias de producción del api.
# - runtime: imagen final no-root, sin código fuente, sin devDependencies y
#   sin .env (los secretos llegan por variables de entorno del servidor).
#
# El despliegue de migraciones y el arranque viven en
# infra/docker/entrypoint.api.sh (tarea 10).

ARG NODE_VERSION=24.22.0
ARG PNPM_VERSION=10.34.9

# ---------------------------------------------------------------------------
# 1) Build
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS build

ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION} --no-fund --no-audit
WORKDIR /repo

# Manifiestos primero para aprovechar la caché de capas. Se incluye el
# manifiesto de mobile porque el lockfile del workspace lo referencia.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/itinerario-core/package.json packages/itinerario-core/package.json
# pnpm aplica el parche de WatermelonDB del workspace aunque el filtro sea api.
COPY patches patches

# Solo el api y sus dependencias de workspace (contracts + itinerario-core).
RUN pnpm install --frozen-lockfile --filter api...

COPY packages/contracts packages/contracts
COPY packages/itinerario-core packages/itinerario-core
COPY apps/api apps/api

# El script `build` del api compila primero contracts y el núcleo puro.
RUN pnpm --filter api build

# ---------------------------------------------------------------------------
# 2) Dependencias de producción
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS prod-deps

ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION} --no-fund --no-audit
WORKDIR /repo

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/itinerario-core/package.json packages/itinerario-core/package.json
COPY patches patches

ENV CI=true
RUN pnpm install --frozen-lockfile --prod --filter api...

# ---------------------------------------------------------------------------
# 3) Imagen final
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000

# tini reenvía señales y evita zombis (apagado ordenado de Nest).
RUN apt-get update \
    && apt-get install -y --no-install-recommends tini \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Árbol de dependencias de producción (se conservan los enlaces relativos de
# pnpm entre apps/api, packages/contracts, packages/itinerario-core y el
# virtual store).
COPY --from=prod-deps --chown=node:node /repo/node_modules /app/node_modules
COPY --from=prod-deps --chown=node:node /repo/apps/api/node_modules /app/apps/api/node_modules
COPY --from=prod-deps --chown=node:node /repo/apps/api/package.json /app/apps/api/package.json
COPY --from=prod-deps --chown=node:node /repo/packages/contracts/package.json /app/packages/contracts/package.json
COPY --from=prod-deps --chown=node:node /repo/packages/itinerario-core/package.json /app/packages/itinerario-core/package.json

# Artefactos compilados (sin src, sin test, sin tsconfig ni .env).
COPY --from=build --chown=node:node /repo/apps/api/dist /app/apps/api/dist
COPY --from=build --chown=node:node /repo/packages/contracts/dist /app/packages/contracts/dist
COPY --from=build --chown=node:node /repo/packages/itinerario-core/dist /app/packages/itinerario-core/dist

COPY --chown=node:node infra/docker/entrypoint.api.sh /app/entrypoint.sh
RUN chmod 0555 /app/entrypoint.sh \
    && mkdir -p /app/apps/api \
    && chown -R node:node /app

USER node
WORKDIR /app/apps/api

EXPOSE 3000

# Sondeo real del contrato GET /health (no basta con que el proceso viva).
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--", "/app/entrypoint.sh"]
