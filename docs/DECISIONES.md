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

## Pendientes

- **ESLint / `lint:arch`**: no existen todavía; se configuran en BACK-01. DB-01 se valida con `typecheck` y pruebas.
- **BACK-01** debe integrar `DATABASE_URL` y `TEST_DATABASE_URL` en `config/env.schema.ts`, y decidir la estrategia de migraciones compiladas para producción.
- **DB-03**: el CSV `seeds/data/municipios.csv` no está en el paquete; habrá que solicitarlo antes de sembrar centroides.
- **DB-03**: los archivos de spec `QA-01`, `FRONT-10` y `FRONT-11` no existen en `docs/specs/`; se preguntará al llegar a esos pasos.
- El stack anterior (`...\Trekko\trekko-api`) quedó detenido; reiniciarlo con su propio `docker compose up -d` cuando se necesite.
