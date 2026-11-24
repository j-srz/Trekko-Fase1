# AGENTS.md — Trekko

Monorepo **spec-driven**. La implementación avanza un paso de `docs/specs/` a la vez y cada paso requiere aprobación humana antes del siguiente. Estado actual: **DB-01 y BACK-01 aprobados** (API NestJS 11 operativa en `apps/api`); el siguiente paso es FRONT-01 (Expo).

## Fuente de verdad y flujo de trabajo

- Las specs están en `docs/specs/` (no en `/specs`). Precedencia: spec original → contratos → `01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` → archivo del paso.
- Antes de codificar un paso: leer su archivo + `00`, `01` y los contratos. Si falta un dato o hay contradicción, **detenerse y preguntar**; no inventar endpoints, columnas ni versiones.
- Implementar **solo** el paso asignado y **solo** los archivos de su sección "Archivos permitidos". Cualquier archivo/decisión extra debe registrarse en `MODIFICACIONES.md` (raíz) y `docs/DECISIONES.md`, y el avance se marca en `docs/PROGRESO.md`.
- Ramas `step/<ID>`; un commit por tarea con Conventional Commits (`feat(catalogo): …`, `chore(db): …`).
- Archivos que el paquete **no incluye** (no inventarlos): `Trekko_Especificaciones.md` (fuente original), `qa/QA-01*`, `FRONT-10`, `FRONT-11`. Preguntar al llegar a esos pasos.
- Estructura obligatoria del repo y reglas de frontera: `docs/specs/01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` §2–§4. En resumen: un módulo solo importa de otro vía `modules/<otro>/index.ts`; SQL solo en `repositories/`; móvil `Screen → hook → service`; `packages/itinerario-core` sin Node/React/Expo.

## Comandos (pnpm vía corepack)

`corepack enable` falla con EPERM en esta máquina (Program Files); usar siempre el proxy:

```powershell
corepack pnpm install
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint          # ESLint 10 (flat config)
corepack pnpm --filter api lint:arch     # dependency-cruiser: fronteras de módulos
corepack pnpm --filter api test          # 7 suites: db-base + BACK-01 (requiere db:up)
corepack pnpm --filter api build
corepack pnpm --filter api start:dev      # API en :3000; Swagger en /docs
corepack pnpm --filter api test:db
corepack pnpm --filter api exec jest --runInBand test/db-base.e2e-spec.ts   # un solo archivo
corepack pnpm --filter api exec jest --runInBand -t "PostGIS"               # un solo test
```

- La verificación válida es `typecheck` → `lint` → `lint:arch` → `test` → `build` (misma secuencia que la CI).
- Los scripts del api encadenan `tsc -p ../../packages/contracts/tsconfig.json` (compila `@trekko/contracts` a `dist`) porque el api consume el paquete compilado en runtime.
- Node fijado en `.nvmrc` (24.22.0); pnpm fijado en `packageManager` (10.34.9). No usar npm/yarn.

## Base de datos local

```powershell
corepack pnpm db:up        # docker compose -f infra/docker/docker-compose.dev.yml up -d
corepack pnpm db:down      # conserva el volumen
corepack pnpm --filter api db:migrate
corepack pnpm --filter api db:revert
corepack pnpm --filter api db:migrate:test
```

- Docker Desktop debe estar corriendo. Contenedor `trekko-db-dev` (`postgis/postgis:17-3.7`), volumen `trekko_pgdata_dev`, publicado **solo** en `127.0.0.1:5432`.
- `initdb/01-extensiones.sql` corre **una sola vez** al crear el volumen: crea `trekko_test` e instala las extensiones. Si hay que recrear: `docker compose … down -v` (borra datos).
- `apps/api/.env` está ignorado por git. En un clon nuevo: copiar `.env.example` y usar la contraseña dev del compose (`trekko_dev_only`) o definir `POSTGRES_PASSWORD`.
- `data-source.ts` elige `TEST_DATABASE_URL` si `NODE_ENV=test` (Jest lo pone solo) o si el script es `db:migrate:test`; en cualquier otro caso usa `DATABASE_URL`. **Nunca** apuntar las pruebas a `trekko_dev`: el test ejecuta `up → down → up`.
- `db:migrate:test` no crea la BD: debe existir (la crea el initdb). El test de DB-01 aplica la migración por sí mismo.
- El `down` de `Base` **conserva `postgis`** y elimina `pgcrypto`, `citext` y `pg_trgm`. No editar migraciones ya aplicadas; crear una nueva.
- Las migraciones usan SQL crudo en `up/down`, nombre `<epoch-ms>-<PascalCase>.ts`, y el glob de `data-source.ts` carga `*.{ts,js}`.

## Trampas conocidas

- **NestJS está fijado en 11.2.11, NO en la 12 vigente**: Nest 12 se publica ESM-puro y **Jest 29 (fijado por la spec) no puede cargarlo**. No subir de major sin resolver primero la pila de pruebas (decisión B0101-01; reevaluar en BACK-07).
- `apps/api/test/db-base.e2e-spec.ts` afirma que **no hay tablas de negocio**. Al implementar DB-02 fallará: ajustar ese test (o retirar la aserción) en ese paso y registrarlo; no desactivar el resto.
- Hay un proyecto anterior en `..\Trekko\trekko-api` con su propio compose que ocupa **5432 y 3000** (`trekko-postgres`, `trekko-api`, `trekko-minio`). Fue detenido, no borrado. No eliminar sus volúmenes ni levantarlo mientras se trabaja aquí.
- Versiones fijadas a propósito y no obvias: **TypeORM 0.3.31**, **TypeScript 5.9.3**, **Jest 29.7 + ts-jest 29.4**, **NestJS 11.2.11** (ver arriba). No actualizar majors sin validar y registrar la decisión.
- **depcruiser (`lint:arch`) requiere `tsPreCompilationDeps: true`** (ya configurado): sin él, los imports usados solo como TIPO (p. ej. `constructor(ds: DataSource)`) se eliminan al transpilar y la regla de SQL solo-en-repositories dejaría pasarlos. También rechaza regex "inseguras": mantener los patrones simples.
- `packages/contracts` se consume COMPILADO (`dist`): tras editarlo hay que recompilar (los scripts del api ya lo encadenan; si se invoca `jest`/`tsc` a mano, compilar antes).
- El `JwtAuthGuard` global es un esqueleto passthrough hasta BACK-02 (decisión B0101-04): no confundir su "dejar pasar" con autenticación real.
- El `package.json` raíz define scripts `db:up/db:down/db:logs`; los scripts de BD de la app viven en `apps/api/package.json`.
- La CI (`.github/workflows/ci.yml`) **nunca se ha ejecutado**: el repo no tiene remote. Ejecutarla al publicar el repo.
- `pnpm install` avisa "Ignored build scripts: esbuild, bcrypt…"; es esperado (`tsx` funciona igual y `bcrypt@6` usa prebuilds en runtime, verificado).
