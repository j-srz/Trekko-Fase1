# MODIFICACIONES — Bitácora de cambios y decisiones del agente

> Regla: toda decisión, archivo o ajuste **no definido explícitamente** en `docs/specs/` se registra aquí antes o durante su implementación.
> Este archivo es acumulativo: no se borran entradas anteriores.

---

## Fecha y Paso/Spec
**2026-11-24 — Fase de análisis previa (sin código). Lectura completa de `docs/specs/`.**

## Qué se agregó o cambió
- Se creó este archivo (`MODIFICACIONES.md`) en la raíz del proyecto, según lo solicitado.
- No se ha creado ni modificado código, configuración ni dependencias todavía.
- Observaciones detectadas al leer el paquete de especificaciones:
  1. El paquete de specs está en `docs/specs/`, no en `/specs` en la raíz.
  2. La "fuente de verdad" citada (`Trekko_Especificaciones.md`) no está incluida en el paquete.
  3. El índice menciona `contratos/`, `db/`, `back/`, `front/` y `qa/`, pero en el paquete real los contratos están en la raíz de `docs/specs/` (sin carpeta `contratos/`) y no existen `qa/QA-01`, `FRONT-10` ni `FRONT-11`.
  4. El repositorio aún no existe como código: solo hay `docs/`. No hay `package.json`, `pnpm-workspace.yaml`, `apps/`, `packages/` ni `infra/`.
  5. Entorno local: Node `v24.22.0`, Docker CLI `29.9.1` con Docker Compose `v5.6.0`, `corepack` `0.36.0`, Git `2.45.1`. **pnpm no está instalado** y **el daemon de Docker Desktop no está corriendo**.
  6. El Paso 1 (DB-01) exige `apps/api/package.json` y la estructura mínima (`infra/docker/`, `apps/api/src/database/`), aunque el bootstrap formal de NestJS corresponde a BACK-01.

## Motivo
- Cumplir la regla de crear `MODIFICACIONES.md` desde el inicio y dejar constancia de lo que no está en las specs antes de escribir el Paso 1.

## Archivos afectados
- `MODIFICACIONES.md` (nuevo)

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 1 / DB-01 (Entorno, extensiones, enums).**

## Qué se agregó o cambió
- **Esqueleto mínimo del monorepo** (necesario para `pnpm --filter api`): `package.json` raíz con `packageManager: pnpm@10.34.9`, `pnpm-workspace.yaml` (`apps/*`, `packages/*`), `.nvmrc` (`24.22.0`), `.gitignore`, `packages/.gitkeep`, y en `apps/api/`: `package.json`, `tsconfig.json` (strict), `jest.config.js`.
- **Dependencias fijadas exactas** (sin `^`): `typeorm 0.3.31`, `pg 8.23.1`, `dotenv 18.0.10`, `reflect-metadata 0.2.2`; dev: `typescript 5.9.3`, `tsx 4.23.15`, `jest 29.7.0`, `ts-jest 29.4.15`, `@types/jest 29.5.14`, `@types/node 24.19.2`, `@types/pg 8.23.1`.
- **Docker de desarrollo**: `infra/docker/docker-compose.dev.yml` con `postgis/postgis:17-3.7`, volumen `trekko_pgdata_dev`, puerto `127.0.0.1:${POSTGRES_PORT:-5432}`, healthcheck `pg_isready`, `TZ=UTC`, locale `C.UTF-8`.
- **initdb**: `infra/docker/initdb/01-extensiones.sql` crea `trekko_test` e instala `postgis`, `pgcrypto`, `citext` y `pg_trgm` en ambas bases.
- **DataSource**: `apps/api/src/database/data-source.ts` (`synchronize:false`, `migrationsRun:false`, migraciones por glob compatible con Windows; destino dev/test por `NODE_ENV` o `npm_lifecycle_event`).
- **Migración Base**: `apps/api/src/database/migrations/1795538794792-Base.ts` con las 4 extensiones, `set_updated_at()` y los 6 enums de Fase 1; `down` simétrico que conserva PostGIS.
- **`.env.example`** con placeholders + `apps/api/.env` local (ignorado por git) con la contraseña solo-dev.
- **Scripts** en `apps/api`: `typecheck`, `db:migrate`, `db:revert`, `db:migrate:test`, `test`, `test:db`; scripts de conveniencia en la raíz: `db:up`, `db:down`, `db:logs`.
- **Test de integración**: `apps/api/test/db-base.e2e-spec.ts` (7 casos, incluido `up → down → up`).
- **Documentación**: `docs/DECISIONES.md` (17 decisiones DB01-01…DB01-17 + pendientes), `docs/PROGRESO.md` (DB-01 en 🟨, pendiente de revisión).
- **Git**: `git init`, rama `step/DB-01` y commits por tarea (más un commit inicial de esqueleto).

## Motivo
- DB-01 necesita ejecutarse con `pnpm --filter api` y un runner de migraciones, pero el proyecto NestJS formal corresponde a BACK-01.
- La spec no define: versión de PostGIS, usuario de BD, variable para la BD de pruebas, responsabilidad del initdb vs. migración, runner de TypeScript, versiones de librerías ni puerto/credenciales de desarrollo.
- El archivo de test se pide en la tarea 4 pero no figuraba en "Archivos permitidos"; el humano lo autorizó junto con el andamiaje de Jest.
- `corepack enable` falló con `EPERM` sobre `C:\Program Files\nodejs` (requiere administrador); se usa `corepack pnpm …`. No se modificó la configuración global de Node/npm.

## Archivos afectados
- `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.nvmrc`, `.gitignore`, `packages/.gitkeep`
- `apps/api/package.json`, `apps/api/tsconfig.json`, `apps/api/jest.config.js`, `apps/api/.env.example`, `apps/api/.env`
- `apps/api/src/database/data-source.ts`, `apps/api/src/database/migrations/1795538794792-Base.ts`
- `apps/api/test/db-base.e2e-spec.ts`
- `infra/docker/docker-compose.dev.yml`, `infra/docker/initdb/01-extensiones.sql`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 1 / DB-01 — Entorno local y validación.**

## Qué se agregó o cambió
- Se detuvieron (sin borrar contenedores ni volúmenes) los contenedores preexistentes `trekko-api`, `trekko-postgres` y `trekko-minio` del proyecto `...\DesEmprendedores\Trekko\trekko-api`, por conflicto en los puertos 5432 y 3000. Decisión aprobada por el humano.
- Se eliminó un volumen vacío creado en el primer intento (`trekko_trekko_pgdata_dev`) al fijar el nombre explícito `trekko_pgdata_dev`.
- Validaciones ejecutadas: `docker compose up -d` (contenedor `healthy`), `db:migrate` → `db:revert` → `db:migrate`, `db:migrate:test`, `typecheck` y `test` (7/7).
- Evidencia: PostgreSQL 17.12 + PostGIS 3.7.0; `PostGIS_Version()` responde en `trekko_dev` y `trekko_test`; la única tabla de `public` es `spatial_ref_sys` (propiedad de la extensión) y `migrations` (de TypeORM); el puerto está publicado solo en `127.0.0.1`.

## Motivo
- Cerrar los criterios de aceptación de DB-01 y dejar evidencia reproducible.
- **No aplica `lint`**: ESLint y `lint:arch` se configuran en BACK-01 (registrado como pendiente en `docs/DECISIONES.md`).

## Archivos afectados
- `infra/docker/docker-compose.dev.yml` (nombre de volumen explícito)
- `MODIFICACIONES.md`, `docs/DECISIONES.md`, `docs/PROGRESO.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Fuera de paso: instrucciones para agentes.**

## Qué se agregó o cambió
- Se creó `AGENTS.md` en la raíz con el flujo spec-driven, comandos reales (`corepack pnpm`), operación de la BD local y trampas conocidas (test de "sin tablas" que caducará en DB-02, stack anterior detenido, versiones fijadas).

## Motivo
- No está definido en `docs/specs/`; se solicitó explícitamente para que futuras sesiones de OpenCode no repitan errores de entorno ni rompan el orden de los pasos.

## Archivos afectados
- `AGENTS.md` (nuevo), `MODIFICACIONES.md`


