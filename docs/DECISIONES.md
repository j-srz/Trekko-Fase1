# DECISIONES — Registro de decisiones técnicas de Trekko

> Registro exigido por `docs/specs/01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` §7.
> Las decisiones son editables por el equipo humano. Un agente no las cambia por su cuenta.
> La bitácora de cambios del agente vive en `MODIFICACIONES.md` (raíz).

## DB-01 — Entorno de base de datos (2026-11-24)

| ID | Decisión | Motivo | Estado |
|---|---|---|---|
| DB01-01 | Imagen **`postgis/postgis:17-3.7`** → **PostgreSQL 17.12** + **PostGIS 3.7.0** | La spec pide versión fijada; 17 es la LTS actual y 3.7 la última estable del tag oficial | Aprobado |
| DB01-02 | En desarrollo se usa el usuario **`postgres`** (superusuario) | Simplifica `CREATE EXTENSION`; entorno solo local en `127.0.0.1`. El rol de mínimo privilegio se definirá en BACK-07 | Aprobado |
| DB01-03 | Dos bases en el mismo contenedor: **`trekko_dev`** (la crea `POSTGRES_DB`) y **`trekko_test`** (la crea `initdb/01-extensiones.sql`) | Aísla pruebas de desarrollo con un solo contenedor | Aprobado |
| DB01-04 | Variable **`TEST_DATABASE_URL`** en `.env.example` | `db:migrate:test` necesita un destino explícito; no existía en `01 §5` | Aprobado |
| DB01-05 | El `initdb` crea las 4 extensiones en ambas bases; la migración `Base` las repite con `IF NOT EXISTS` | Permite que la migración funcione en entornos que no usan este compose | Aprobado |
| DB01-06 | El `down` de `Base` **conserva `postgis`** y elimina `pg_trgm`, `citext`, `pgcrypto` | `postgis` la instala el `initdb` y puede ser compartida; se evita romper el clúster | Aprobado |
| DB01-07 | Puerto host **`5432`**, publicado solo en **`127.0.0.1`**, sobreescribible con `POSTGRES_PORT` | Requisito de seguridad (no exponer 5432 a la red) | Aprobado |
| DB01-08 | Contraseña **solo-dev** por defecto en el compose (`trekko_dev_only`) y `.env` local ignorado por git; `.env.example` usa placeholders | Permite levantar sin fricción sin versionar secretos | Aprobado |
| DB01-09 | TypeORM **0.3.31** (no 1.x) | API estable de `DataSource`/migraciones usada por este paquete; se revisará en BACK-01 | Aprobado |
| DB01-10 | TypeScript **5.9.3** (no 6/7) y Jest **29.7.0** + ts-jest **29.4.15** | Compatibilidad verificada de la cadena de pruebas; BACK-01 puede subir de major de forma controlada | Aprobado |
| DB01-11 | Runner de migraciones con **`tsx`**, sin `ts-node` | Compatible con Node 24 y multiplataforma | Aprobado |
| DB01-12 | El destino dev/test se resuelve por `NODE_ENV=test` o por el script `db:migrate:test` (vía `npm_lifecycle_event`) | Evita dependencias extra (`cross-env`) y funciona en Windows y Linux | Aprobado |
| DB01-13 | Andamiaje mínimo de **Jest** en `apps/api` durante DB-01 | El criterio del paso exige un test de integración; BACK-01 lo completa | Aprobado |
| DB01-14 | Volumen nombrado explícito **`trekko_pgdata_dev`** | Evita el prefijo automático del proyecto y facilita respaldos | Aprobado |
| DB01-15 | `pnpm` se invoca mediante **`corepack pnpm`** | `corepack enable` falló con EPERM sobre `C:\Program Files\nodejs` (requiere administrador) | Aprobado |
| DB01-16 | Se detuvieron (sin borrar) los contenedores preexistentes `trekko-api`, `trekko-postgres` y `trekko-minio` del proyecto `...\Trekko\trekko-api` | Ocupaban los puertos 5432 y 3000; sus volúmenes y datos quedaron intactos | Aprobado por el humano |
| DB01-17 | `git init`, rama `step/DB-01` y un commit por tarea, más un commit inicial de esqueleto | Protocolo 00 §4 R6 | Aprobado |

## BACK-01 — Bootstrap NestJS y capa común (2026-11-24)

| ID | Decisión | Motivo | Estado |
|---|---|---|---|
| B0101-01 | **NestJS 11.2.11** (CJS) y no la 12 vigente | Nest 12 se publica ESM-puro (`"type": "module"`, sin build CJS): el servidor funciona (Node 24 `require(esm)`) pero **Jest 29 — fijado por 01 §1 Tabla 13 y BACK-01 t1 — no puede cargar ESM** (`Cannot use import statement outside a module`); la doc oficial de Nest 12 cambió su stack por defecto a Vitest. Mantener la spec exige Nest 11; la migración a Nest 12+Vitest se reevaluará en BACK-07 | Aprobado por el humano (conflicto ESM) |
| B0101-02 | Matriz de versiones exactas (sin `^`): core/common/platform-express/testing `11.2.11`, cli `11.0.24`, config `4.0.4`, typeorm `11.0.3`, swagger `11.4.8`, throttler `6.8.0`, event-emitter `3.1.0`, schedule `6.1.3`, jwt `11.0.2`, passport `11.0.5`, passport `0.7.0`, passport-jwt `4.0.1`, nestjs-pino `5.3.2` (+pino `10.4.0`, pino-http `11.0.0`), helmet `8.3.0`, class-validator `0.15.1`, class-transformer `0.5.1`, rxjs `7.8.2`, zod `4.6.7`, bcrypt `6.0.0`, supertest `7.3.2`, eslint `10.15.0`, typescript-eslint `8.74.0`, @eslint/js `10.0.1`, dependency-cruiser `18.9.0`, @types/express `5.0.6`, @types/passport `1.0.17`, @types/passport-jwt `4.0.1`, @types/supertest `7.2.1`. Paquetes no listados por la spec pero imprescindibles, agregados y registrados: núcleo @nestjs/core/common/platform-express, @nestjs/testing, @nestjs/cli, rxjs, passport, pino, pino-http, stack de ESLint, dependency-cruiser y @types | BACK-01 t1 exige versiones fijadas; peers verificados contra Nest 11 + TS 5.9.3 + TypeORM 0.3.31 | Aprobado (ajustado tras el conflicto ESM) |
| B0101-03 | Matriz de variables F1 (zod). Requeridas: `DATABASE_URL`, `JWT_ACCESS_SECRET` (≥32), `CORS_ORIGINS` (sin `*`), `THROTTLE_TTL`, `THROTTLE_LIMIT`. Defaults de la spec: `PORT=3000`, `JWT_ACCESS_TTL=900`, `REFRESH_TTL_DAYS=30`, `BCRYPT_COST=12`, `LOGIN_THROTTLE_LIMIT=5`, `ITINERARIO_*` (5/40/1.3). Opcionales: `PASARELA*`, `ADMIN_SEED_*`, `TEST_DATABASE_URL` (solo migraciones/pruebas, nunca requerida al arranque) y `SWAGGER_ENABLED` (nueva, no está en 01 §5, se registra aquí). Excluidas por ser F2: `GRUPO_SECRET_KEY`, `STORAGE_*`, `EXPO_PUSH_*`, `GOOGLE_MAPS_API_KEY` | "todas las que apliquen a F1" no definía qué era requerido | Aprobado (P2) |
| B0101-04 | `JwtAuthGuard` registrado como APP_GUARD desde BACK-01, esqueleto passthrough: respeta `@Publico()` y deja pasar lo demás hasta que BACK-02 implemente la estrategia | La spec lo quiere "global por defecto" ya; sin endpoints de negocio no hay riesgo; prueba la wiring y /health queda público de verdad | Aprobado (P3) |
| B0101-05 | CI con servicio `postgis/postgis:17-3.7` + secretos desechables; pasos: instalar → lint → lint:arch → test → build | `test` incluye e2e que exigen BD viva; sin servicio la CI no puede estar verde | Aprobado (P4) |
| B0101-06 | `packages/contracts` como paquete workspace `@trekko/contracts` compilado a `dist` (main/types → dist); el api lo consume con `workspace:*` y encadena su build (`tsc -p ../../packages/contracts/tsconfig.json`) en typecheck/test/build/start:dev | Los guards importan el enum `Rol` en runtime; un `main` a TS no lo cargaría Node |
| B0101-07 | La tarea 10 (contracts) se ejecutó antes que la 5 (RolesGuard importa `Rol`) | Dependencia técnica; el historial de commits conserva una entrada por tarea |
| B0101-08 | Health en `src/common/health/` (§2 no le asigna ubicación; el contrato E-23 lo pone en "common"); `SELECT 1` es la única sentencia sancionada fuera de repositories/ (sondeo de infraestructura, no lógica de negocio) | Necesita `DataSource` para verificar la conexión |
| B0101-09 | Códigos no definidos en el contrato: 500 → `ERROR_INTERNO` (mensaje genérico; stack solo en logs), fallo de salud → 503 `SERVICIO_NO_DISPONIBLE`; una HttpException con `{codigo, mensaje}` propio se respeta tal cual (p. ej. 409 `CORREO_EN_USO` en BACK-02); 409 sin código propio → `ERROR_INTERNO` genérico | CONTRATO_API_REST §1 no lista 500 ni un 409 genérico |
| B0101-10 | La app corre con `nest start --watch` / `nest build` (@nestjs/cli devDep); `tsx` queda SOLO para migraciones | esbuild (tsx) no emite `emitDecoratorMetadata` y rompe la DI de Nest; las migraciones son SQL crudo y no lo necesitan |
| B0101-11 | ESLint 10 flat config (`eslint.config.mjs`) sin prettier; `no-console` como error (01 §7); typescript-eslint recommended; globals CJS para `jest.config.js` | BACK-01 introduce el `lint` que exige la CI |
| B0101-12 | jest.config ampliado: unitarias en `src/**/__tests__/*.spec.ts` + e2e en `test/*.e2e-spec.ts`; setupFiles `reflect-metadata` + `dotenv/config` + `test/setup-e2e.ts` (apunta `DATABASE_URL` a `TEST_DATABASE_URL`); helper `test/crear-app.ts` replica la wiring de `main.ts` (mantener a mano) | Tarea 11; las pruebas nunca tocan `trekko_dev` (regla DB-01) |
| B0101-13 | contracts: tipos de §4.1–4.5 (F1); §4.6 (F2) se difiere a BACK-08/09; `ResenaPublica` queda mínima `{ id }` y `RutaParada` mínima `{ poiId, orden, duracionVisitaMin }` hasta sus pasos | No inventar formas que la spec no define |
| B0101-14 | helmet con `contentSecurityPolicy: false` (Swagger UI inyecta scripts inline; Nginx refuerza cabeceras en BACK-07); `trust proxy = 1` (un salto Nginx) | Infra §8: Nginx delante del api |
| B0101-15 | Orden de guards APP_GUARD: Throttler → JwtAuthGuard → RolesGuard | Rate-limit barato antes de autenticar/autorizar |
| B0101-16 | Pino level info; redacción de `authorization`, `cookie`, `password`, `refreshToken`; `autoLogging.ignore` para `/health`; sin pino-pretty (JSON también en dev) | 01 §4 "Pino estructurado con requestId"; se registra que no se agrega pino-pretty |
| B0101-17 | `respuestaPaginada()` vive junto a `PaginacionDto` en `common/dto/paginacion.dto.ts` | La spec pide DTO y helper sin separar archivos |
| B0101-18 | `puntoDesde(lat, lng)` devuelve `{ lng, lat }` (lng primero para `ST_MakePoint`) | 01 §4 "lng primero"; la firma TS evita confundir el orden |
| B0101-19 | e2e del 400 usa un controlador efímero declarado dentro del propio test (nunca en `src`) | BACK-01 no puede exponer endpoints de negocio |
| B0101-20 | `.env` local con secretos solo-dev (no versionado); la CI provee variables con valores desechables explícitos | Cero secretos en repo (§7) |
| B0101-21 | `envFilePath` resuelto por `__dirname` (`dist/../.env` en build, `src/../.env` en pruebas) | El arranque no depende del CWD (hallazgo al validar fail-fast desde la raíz) |
| B0101-22 | depcruiser con `tsPreCompilationDeps: true` + `tsConfig` del api; reglas 2 y 3 matchean rutas resueltas de `.pnpm` y specs sin resolver (sin anclas) | Los imports usados SOLO como tipo (`constructor(ds: DataSource)`) se eliminan al transpilar y sql-only-in-repositories dejaría pasarlos; depcruiser también valida regex "seguras" y rechazó un patrón complejo |
| B0101-23 | `bcrypt@6` con script de build ignorado por pnpm 10: node-gyp-build resuelve la prebuild en runtime; smoke-test de hash OK en Node 24/win-x64 | Verificado localmente antes de confiar |

## Pendientes

- **BACK-02**: implementar la estrategia JWT y reemplazar el cuerpo passthrough del `JwtAuthGuard` (decisión B0101-04); poblar `UsuarioAutenticado` desde el payload real.
- **BACK-04 / BACK-08**: completar las formas mínimas de `RutaParada` y `ResenaPublica` en `@trekko/contracts` (B0101-13).
- **BACK-07**: reevaluar la migración a Nest 12 (+Vitest) como decisión registrada; elidida en BACK-01 por el conflicto ESM/Jest (B0101-01). La estrategia de migraciones compiladas para producción sigue pendiente.
- **CI**: `ci.yml` está listo pero **sin ejecutar**: el repo aún no tiene remoto en GitHub. Correrla al publicar el repo.
- **DB-03**: el CSV `seeds/data/municipios.csv` no está en el paquete; habrá que solicitarlo antes de sembrar centroides.
- **DB-03**: los archivos de spec `QA-01`, `FRONT-10` y `FRONT-11` no existen en `docs/specs/`; se preguntará al llegar a esos pasos.
- El stack anterior (`...\Trekko\trekko-api`) quedó detenido; reiniciarlo con su propio `docker compose up -d` cuando se necesite.
