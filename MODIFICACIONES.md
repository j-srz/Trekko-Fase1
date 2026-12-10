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

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 2 / BACK-01 (Bootstrap NestJS y capa común).**

## Qué se agregó o cambió
- **Contratos compartidos (tarea 10, ejecutada primero por dependencia):** `packages/contracts` como paquete workspace `@trekko/contracts` compilado a `dist` (package.json, tsconfig, `src/enums.ts` con `Rol`, `EstadoRuta`, `TipoRuta`, `PlanSuscripcion`, `EstadoSuscripcion` — valores 1:1 con los ENUM de la migración Base — y tipos de `CONTRATO_API_REST §4.1–4.5`). El api lo consume con `workspace:*` y encadena su build en `typecheck`/`test`/`build`/`start:dev` (B0101-06/07). Se eliminó `packages/.gitkeep`.
- **Proyecto Nest (tarea 1):** `apps/api/package.json` con matriz de versiones exactas (B0101-02). **Cambio de major durante el paso (aprobado por el humano):** se arrancó con NestJS 12.6.0 y se revirtió a **NestJS 11.2.11** porque Nest 12 es ESM-puro y Jest 29 — fijado por la spec — no puede cargarlo (B0101-01). Paquetes agregados no listados por la spec y registrados: `@nestjs/core/common/platform-express/testing`, `@nestjs/cli`, `rxjs`, `passport`, `pino`, `pino-http`, stack ESLint 10 + typescript-eslint 8.74, `dependency-cruiser`, `@types/express|passport|passport-jwt|supertest`. Scripts nuevos: `build`, `start:dev`, `start:prod`, `lint`, `lint:arch`. `bcrypt@6` verificado con smoke-test (prebuild en runtime, pnpm ignora su build script — B0101-23). `tsconfig.build.json` nuevo (rootDir src, sin pruebas).
- **Esqueleto de módulos (tarea 2):** los 7 módulos de 01 §2 presentes — F1 (`auth`, `catalogo`, `rutas`, `anfitriones`) con la estructura interna §2.1 (`index.ts` vacío, `<modulo>.module.ts` mínimo, `.gitkeep` en subcarpetas); F2 (`gamificacion`, `social`, `analitica`) solo carpeta + `.gitkeep`. Placeholders `.gitkeep` en `common/pipes/`, `common/sync/`, `database/seeds/`, `cli/` para fidelidad al árbol §2.
- **Config validada (tarea 3):** `config/env.schema.ts` (zod 4, matriz B0101-03, mensaje de error claro variable por variable por stderr) y `config/configuration.ts` (AppConfig tipado, `crearConfiguracion` usable con y sin argumento). `.env.example` ampliado a todas las variables F1 (placeholders, sin secretos) y `.env` local regenerado con secreto aleatorio solo-dev. `SWAGGER_ENABLED` es nueva y quedó registrada.
- **Bootstrap (tarea 4):** `main.ts` (helmet con CSP off, CORS desde `CORS_ORIGINS`, `ValidationPipe` whitelist/forbidNonWhitelisted/transform, sin prefijo global, `trust proxy=1`, `enableShutdownHooks`, Pino como logger, Swagger en `/docs` condicionado) y `app.module.ts` (Config+Logger+Throttler+TypeORM+EventEmitter+Schedule, `envFilePath` por `__dirname` — B0101-21).
- **Capa común (tarea 5):** `common/decorators` (`@Publico`, `@Roles`, `@UsuarioActual`), `common/guards` (`JwtAuthGuard` passthrough global — B0101-04 — y `RolesGuard` fail-closed con jerarquía de 01 §4), `common/filters/http-exception.filter.ts` (formato del contrato, sin stack/detalles del driver, requestId, `detalles` solo en 400), `common/interceptors/request-id.interceptor.ts`, `common/dto/paginacion.dto.ts` (+`respuestaPaginada`), `common/utils/{dinero,fechas,geo}.ts` (haversine, `puntoDesde` lng-primero, centavos, fechas/horas con `24:00` como cierre).
- **Throttler (tarea 6):** `ThrottlerModule.forRootAsync` desde config, `APP_GUARD` Throttler primero (B0101-15), 429 con `DEMASIADAS_PETICIONES`.
- **TypeORM (tarea 7):** `forRootAsync` con `synchronize:false`, `autoLoadEntities:true`, `logging:['error']`; `data-source.ts` de DB-01 intacto para migraciones.
- **Health + Swagger (tarea 8):** `common/health/` con `GET /health` `@Publico` (SELECT 1 — B0101-08; fallo → 503 SERVICIO_NO_DISPONIBLE). Swagger UI validado en `/docs`.
- **Fronteras (tarea 9):** `.dependency-cruiser.cjs` en la raíz con las 3 reglas (cross-module internals, sql-only-in-repositories, contracts-no-logic) + `tsConfig` y `tsPreCompilationDeps:true` (B0101-22). **Criterio probado y revertido:** con violaciones deliberadas en las 3 reglas se obtuvieron 8 errores; al revertir, verde (65 módulos, 98 dependencias). Descubrimientos documentados: regex "seguras" de depcruiser; imports solo-tipo se eliminan al transpilar.
- **Pruebas (tarea 11):** unitarias del filtro (7 casos: 400 con detalles, 429, 401/404, 503 con código propio, 409→ERROR_INTERNO, 500 sin stack, requestId con respaldo), unitarias de env.schema+configuration (13) y de utils (12); e2e `/health` (200, @Publico, x-request-id entrante y generado), e2e 400 (controlador efímero dentro del test — B0101-19 — campo extra → DATOS_INVALIDOS con `detalles`, cuerpo válido → 201, 404 NO_ENCONTRADO) y e2e 429 (límite 2, restaura env). `jest.config.js` ampliado (B0101-12) + `test/setup-e2e.ts` + `test/crear-app.ts`.
- **CI (tarea 12):** `.github/workflows/ci.yml` con servicio `postgis/postgis:17-3.7`, `pnpm/action-setup@v4` + `setup-node@v4` (`.nvmrc`, cache pnpm), pasos instalar → lint → lint:arch → test → build; secretos desechables explícitos (B0101-05/20). **Sin ejecutar: no hay remote GitHub** (registrado en Pendientes).
- **ESLint (para el `lint` de la CI):** `apps/api/eslint.config.mjs` (B0101-11).
- **Documentación:** `docs/DECISIONES.md` (B0101-01…23 + Pendientes actualizados), `docs/PROGRESO.md` (BACK-01 🟨), este registro. `AGENTS.md` actualizado (estado y trampas nuevas).

## Motivo
- Ejecutar ÚNICAMENTE el paso BACK-01 con un commit por tarea. Parada por conflicto crítico: la versión de NestJS vigente (12) es ESM-pura e incompatible con el Jest fijado por la spec; se consultó al humano (P1–P4) y se aprobó Nest 11.
- Detalles técnicos menores resueltos y registrados: ubicación del health, códigos 500/503/409 sin contrato, firma de `puntoDesde`, orden de guards, redacción de logs, `envFilePath` por `__dirname`, regex seguras de depcruiser.

## Archivos afectados
- `apps/api/package.json`, `apps/api/tsconfig.build.json` (nuevo), `apps/api/jest.config.js`, `apps/api/eslint.config.mjs` (nuevo), `apps/api/.env.example`, `apps/api/.env` (no versionado)
- `apps/api/src/main.ts`, `apps/api/src/app.module.ts` (nuevos)
- `apps/api/src/config/{env.schema,configuration}.ts` (nuevos) y `__tests__/env.schema.spec.ts`
- `apps/api/src/common/decorators/{publico,roles,usuario-actual}.decorator.ts` (nuevos)
- `apps/api/src/common/guards/{jwt-auth,roles}.guard.ts` (nuevos)
- `apps/api/src/common/filters/http-exception.filter.ts` y `__tests__/http-exception.filter.spec.ts`
- `apps/api/src/common/interceptors/request-id.interceptor.ts`, `common/dto/paginacion.dto.ts`, `common/utils/{dinero,fechas,geo}.ts` y `__tests__/utils.spec.ts`
- `apps/api/src/common/health/{health.module,health.controller}.ts` (nuevos)
- `apps/api/src/modules/{auth,catalogo,rutas,anfitriones}/` (esqueletos) y `{gamificacion,social,analitica}/.gitkeep`
- `apps/api/src/common/{pipes,sync}/.gitkeep`, `apps/api/src/database/seeds/.gitkeep`, `apps/api/src/cli/.gitkeep`
- `apps/api/test/{setup-e2e,crear-app}.ts`, `test/{health,validacion,throttle}.e2e-spec.ts` (nuevos)
- `packages/contracts/` (nuevo paquete completo), `packages/.gitkeep` (eliminado)
- `.dependency-cruiser.cjs` (nuevo, raíz), `.github/workflows/ci.yml` (nuevo)
- `pnpm-lock.yaml`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 2 / BACK-01 — Validación.**

## Qué se agregó o cambió
- Comandos ejecutados y verdes: `pnpm --filter api typecheck` ✔, `lint` ✔, `lint:arch` ✔ (más prueba de fallo deliberado con 8 violaciones y reversión), `test` ✔ (7 suites, 41 pruebas), `build` ✔ (`dist/main.js`).
- `pnpm --filter api start:dev` arranca en el puerto 3000: `GET /health` → 200 `{status:"ok"}` con `x-request-id`; `GET /docs` → 200 (Swagger UI); ruta inexistente → 404 con el formato del contrato (`NO_ENCONTRADO`, sin stack; el stack completo solo en logs Pino); helmet presente; redacción de cabeceras en logs verificada.
- Fail-fast de config probado dos veces: arrancando sin `.env` alcanzable lista las 5 requeridas faltantes; con `JWT_ACCESS_SECRET` comentada en `.env` falla con "falta la variable JWT_ACCESS_SECRET" y salida no-cero. Se endureció `envFilePath` por `__dirname` tras el hallazgo de CWD (B0101-21).
- Confirmación del runner: Nest 11 restaura la cadena Jest 29.7 + ts-jest de DB-01 sin workarounds.

## Motivo
- Cerrar los criterios de aceptación de BACK-01 con evidencia reproducible.

## Archivos afectados
- `MODIFICACIONES.md`, `docs/DECISIONES.md`, `docs/PROGRESO.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 3 / FRONT-01 (Bootstrap Expo, estructura y tema).**

## Qué se agregó o cambió
- **Bootstrap Expo SDK 58 (t1):** `apps/mobile` como workspace `mobile` con versiones exactas (matriz F0101-01/F0101-04), `expo-router`, `expo-dev-client`, `app.config.ts` (nombre Trekko, esquema `trekko`, `com.trekko.app`, tema claro, permisos de ubicación solo en uso con texto en español, `typedRoutes`), `eas.json` con perfiles `development`/`preview`/`production`, `expo-env.d.ts` versionado, `tsconfig.json` estricto con alias `@/*`, `jest.config.js` (preset expandido — F0101-07), `eslint.config.mjs` y `app/_layout.tsx` + `app/index.tsx`.
- **i18n (t5, adelantada):** `src/core/i18n/es.ts` con todas las cadenas, helper `t('grupo.clave')` y tipo `ClaveCadena` inferido.
- **Tema (t3):** `src/core/theme/tokens.ts` con los 4 colores de marca exactos, variantes accesibles aprobadas, espaciado, radios, tipografía y área táctil por plataforma; `src/core/a11y/contraste.ts` con canales RGB, luminancia, razón de contraste y `cumpleAA`.
- **Componentes base (t4):** `src/shared/ui/{pantalla,boton,tarjeta,campo,chip,banner,estado-vacio,cargando}.tsx` + `index.ts`; todos con `allowFontScaling`, etiquetas/roles/estados accesibles, área táctil mínima y estado comunicado con texto o icono (nunca solo color). `Boton` en `cargando` deshabilita el toque y anuncia `busy`.
- **Estructura y pestañas (t2):** `app/(tabs)/_layout.tsx` con Inicio → Grupos → Mapa → Perfil (orden verificable vía `PESTANAS` exportada) y las 4 pantallas placeholder que solo usan i18n y componentes base; `src/core/{api,auth,db,sync,config,conectividad}`, `src/features` y `app/{(auth),poi,itinerario,ruta,viaje}` con `.gitkeep`.
- **Fronteras (t6):** `no-restricted-imports` para `axios`, `@/core/api*` y `@nozbe/watermelondb*` en `app/**`, `src/shared/**` y `src/features/**` (excepto `services/`); `react/jsx-no-literals` con `allowedStrings` técnicos.
- **Pruebas (t7):** 13 suites / 61 pruebas: contraste (matriz completa + casos que documentan las variantes), tokens, i18n, los 8 componentes base, el orden y render de las 4 pestañas, y `test/lint-fronteras.test.ts` que ejecuta el CLI de ESLint y comprueba que los imports prohibidos fallan y que uno permitido en `services` pasa.
- **CI (t8):** job `mobile` en `.github/workflows/ci.yml` (`lint`, `typecheck`, `test`) sin emulador ni EAS.
- **Documentación:** `docs/DECISIONES.md` (F0101-01…18 + Pendientes), `docs/PROGRESO.md` (FRONT-01 🟨), `AGENTS.md` (estado, comandos y trampas), `.gitignore` (claves de firma, `.metro-health-check*`).

## Motivo
- Ejecutar ÚNICAMENTE FRONT-01 con un commit por tarea. Se adelantaron t5/t3/t4 respecto de t2 por dependencia técnica (F0101-06), igual que el precedente B0101-07.
- Ajustes técnicos no definidos por la spec, registrados: ESLint 9 en mobile por incompatibilidad de `eslint-plugin-react` con ESLint 10 (F0101-05), preset de Jest expandido (F0101-07), `expo-system-ui` añadido para que `userInterfaceStyle: light` aplique en Android (detectado en el primer `expo prebuild`), `PESTANAS` exportada para probar el orden, y `@types/node` en el workspace móvil para la prueba del lint.

## Archivos afectados
- `apps/mobile/package.json`, `app.config.ts`, `eas.json`, `tsconfig.json`, `expo-env.d.ts`, `jest.config.js`, `eslint.config.mjs`
- `apps/mobile/app/_layout.tsx`, `app/index.tsx`, `app/(tabs)/{_layout,inicio,grupos,mapa,perfil}.tsx` y carpetas placeholder con `.gitkeep`
- `apps/mobile/src/core/{i18n/es.ts,theme/tokens.ts,a11y/contraste.ts}` y carpetas `core/*` placeholder
- `apps/mobile/src/shared/ui/*.tsx` y `apps/mobile/src/shared/ui/__tests__/*`
- `apps/mobile/src/core/{a11y,theme,i18n}/__tests__/*`, `apps/mobile/test/{configurar-pruebas.ts,pantallas.test.tsx,lint-fronteras.test.ts}`
- `.github/workflows/ci.yml`, `.gitignore`, `pnpm-lock.yaml`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 3 / FRONT-01 — Incidencias de entorno resueltas durante la implementación.**

## Qué se agregó o cambió
- **ESLint 10 → 9.39.5 en mobile.** Con ESLint 10, `eslint-config-expo@58.0.4` falla en runtime (`eslint-plugin-react@7.37.5` usa `context.getFilename`, eliminado en 10). El api permanece en 10.15.0; el desfase queda aislado por workspace (F0101-05).
- **Preset de Jest expandido.** Jest 30 no resuelve `preset: 'jest-expo'` (ni por nombre ni por ruta absoluta) con node_modules aislados de pnpm en este entorno; se importa el preset con `require` y se expande el objeto (F0101-07).
- **Runtime MSVC ausente.** `unrs-resolver` (usado por Jest 30 y por `eslint-import-resolver-typescript`) no puede cargar su binding nativo porque faltan `msvcp140.dll`/`vcruntime140.dll`. Las validaciones se ejecutaron añadiendo `C:\Program Files\Android\Android Studio\jbr\bin` al `PATH`; la solución permanente es instalar el VC++ Redistributable 2015-2022 (F0101-08).
- **`expo-system-ui@58.0.7` agregado** tras el primer `expo prebuild`: sin él, Android ignora `userInterfaceStyle: light`.
- **Comentario con `*/` dentro de un bloque.** El patrón `src/features/*/services` dentro de un comentario JS cerraba el comentario y rompía la carga de `eslint.config.mjs`; se reescribió como `src/features/<feature>/services`.

## Motivo
- Dejar constancia de bloqueos reales y de sus workarounds, para que la revisión humana pueda reproducir el entorno.

## Archivos afectados
- `apps/mobile/package.json`, `apps/mobile/eslint.config.mjs`, `apps/mobile/jest.config.js`, `apps/mobile/tsconfig.json`
- `MODIFICACIONES.md`, `docs/DECISIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 3 / FRONT-01 — Validación.**

## Qué se agregó o cambió
- **Verificación del workspace móvil:** `corepack pnpm --filter mobile typecheck` ✔, `lint` ✔ y `test` ✔ (**13 suites, 61 pruebas**), incluida la prueba que ejecuta el CLI de ESLint y demuestra que los imports prohibidos fallan y los permitidos en `services` pasan.
- **Revalidación del api tras actualizar el lockfile:** `typecheck` ✔, `lint` ✔, `lint:arch` ✔ (66 módulos, 99 dependencias), `build` ✔.
- **Bundle de producción:** `corepack pnpm exec expo export --platform android` ✔ genera `_expo/static/js/android/entry-*.hbc` (2.9 MB); confirma que Metro resuelve los alias `@/*`, el monorepo pnpm y `@expo/vector-icons`.
- **Proyecto nativo:** `corepack pnpm exec expo prebuild --platform android --clean` ✔; `AndroidManifest.xml` declara `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION` y **no** `ACCESS_BACKGROUND_LOCATION`.
- **Build Android (no completado, F0101-19).** Intentos y causa:
  1. `gradlew :app:assembleDebug` → `Could not start '...\prefab_command.bat'` por los espacios en `Trekko - copia` (CreateProcess error=2).
  2. `subst T:` + `-PreactNativeArchitectures=x86_64` → `CMAKE_OBJECT_PATH_MAX` (265 > 250) por la longitud de `.pnpm`.
  3. Worktree corto `C:\trekko-f01` → `ninja: error: manifest 'build.ninja' still dirty after 100 tries`.
  El emulador `Medium_Phone_API_37.0` sí arrancó (`sys.boot_completed=1`), Metro quedó sirviendo en `:8081` con `adb reverse` y se instaló NDK 27.1, Build-Tools 37 y CMake 3.22.1; aun así el APK no se generó.
- **Limpieza:** se detuvieron Metro y el emulador, se eliminó el worktree `C:\trekko-f01` (con prefijo `\\?\` por rutas largas), se deshizo el `subst T:` y se borraron `apps/mobile/android` y `apps/mobile/dist` (ambos generados e ignorados por git).
- **Criterios de aceptación:** contrastes ✔, lint de fronteras ✔ (probado), accesibilidad de los 8 componentes ✔, orden de las 4 pestañas ✔ (prueba) y app abierta en development build **pendiente** de un entorno con ruta corta sin espacios (F0101-19).

## Motivo
- Cerrar la validación con evidencia reproducible y distinguir con claridad los defectos de código (ninguno) de las limitaciones de la máquina.

## Archivos afectados
- `apps/mobile/android` y `apps/mobile/dist` (generados y eliminados; no versionados)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 3 / FRONT-01 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-01 tal cual, sin ajustes. `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `main` se lleva a punta de `step/FRONT-01` con fast-forward, replicando el cierre de DB-01 y BACK-01.
- Se abre `step/DB-02` (siguiente paso del tablero) sin tocar los artefactos de FRONT-01.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md` (estado del monorepo), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 4 / DB-02 (Usuarios, catálogo, negocios y POIs).**

## Qué se agregó o cambió
- **Migración (t1):** `apps/api/src/database/migrations/1795551487108-CatalogoUsuariosNegocios.ts` con las tablas `municipio`, `categoria`, `usuario`, `refresh_token`, `negocio`, `suscripcion` y `poi`, el DDL exacto de la spec (columnas `citext`/`geometry(Point,4326)`/arreglo `rol_usuario[]`, checks, 13 índices, 3 triggers de `set_updated_at()`) y un `down` sin CASCADE en orden inverso de dependencias.
- **Pruebas (t2):** `apps/api/test/db-esquema-f1.e2e-spec.ts` (14 casos) que verifica tablas/columnas/checks/índices/triggers por nombre en los catálogos de PostgreSQL, unicidad de correo insensible a mayúsculas, `ck_usuario_modo_en_roles`, obligatoriedad de `hash_password` con proveedor local (y su ausencia válida en social), una sola suscripción activa por negocio, rechazo de SRID distinto de 4326, duración positiva, trigger de `updated_at`, uso de `idx_poi_ubicacion_geog` con 1 000 filas y `up → down → up` de DB-02. Las consultas que fallan a propósito usan proveedor social (sin `hash_password`) para que el log de error de TypeORM no muestre valores de esa columna.
- **Ajuste obligado en DB-01:** se retiró de `db-base.e2e-spec.ts` la aserción "no existen tablas de negocio" y su `up → down → up` ahora revierte todas las migraciones aplicadas (DB02-04).
- **Validación (t3):** `db:migrate` aplica la migración; `db:revert` la elimina dejando solo `migrations` y `spatial_ref_sys`; `db:migrate` la reaplica. `db:migrate:test`/e2e hacen el ciclo completo sobre `trekko_test` sin errores.
- **Pruebas y calidad:** `pnpm --filter api typecheck` ✔, `lint` ✔, `lint:arch` ✔ (67 módulos, 100 dependencias), `test` ✔ (**8 suites, 54 pruebas**) y `build` ✔.
- **Documentación:** `docs/DECISIONES.md` (DB02-01…06), `docs/PROGRESO.md` (DB-02 🟨), `AGENTS.md` (la trampa del test de DB-01 queda actualizada), este registro.

## Motivo
- Ejecutar únicamente DB-02 con un commit por tarea y dejar evidencia de que el esquema, las restricciones y el índice geográfico cumplen el DDL sin inventar columnas ni tablas de Fase 2.

## Archivos afectados
- `apps/api/src/database/migrations/1795551487108-CatalogoUsuariosNegocios.ts` (nuevo)
- `apps/api/test/db-esquema-f1.e2e-spec.ts` (nuevo)
- `apps/api/test/db-base.e2e-spec.ts` (ajuste DB02-04)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 4 / DB-02 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó DB-02 tal cual, sin ajustes. `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `main` se lleva a punta de `step/DB-02` con fast-forward.
- DB-03 queda marcado 🟥 **bloqueado** hasta recibir `apps/api/src/database/seeds/data/municipios.csv` (la spec prohíbe inventar coordenadas).

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md` (estado del monorepo), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 5 / DB-03 (Seeds base de Fase 1).**

## Qué se agregó o cambió
- **Desbloqueo del paso — CSV oficial de INEGI:** se generó `apps/api/src/database/seeds/data/municipios.csv` con formato `clave,lat,lng` usando las coordenadas WGS84 publicadas por INEGI. Guía consultada: <https://www.inegi.org.mx/servicios/catalogounico.html> (Servicio Web del Catálogo Único de Claves Geoestadísticas). Endpoint tabular consultado el **2026-11-24**: `https://gaia.inegi.org.mx/wscatgeo/v2/localidades/{cvegeoMunicipio}`:

  | Clave del seed | Clave INEGI (localidad) | Nombre INEGI | lat | lng | URL consultada |
  |---|---|---|---|---|---|
  | `aguascalientes` | `010010001` | Aguascalientes (URBANO) | 21.8798228 | -102.2960467 | <https://gaia.inegi.org.mx/wscatgeo/v2/localidades/01001> |
  | `calvillo` | `010030001` | Calvillo (URBANO) | 21.8469072 | -102.7187506 | <https://gaia.inegi.org.mx/wscatgeo/v2/localidades/01003> |
  | `real-de-asientos` | `010020001` | Asientos (URBANO) | 22.2383169 | -102.0892750 | <https://gaia.inegi.org.mx/wscatgeo/v2/localidades/01002> |
  | `san-jose-de-gracia` | `010080001` | San José de Gracia (URBANO) | 22.1502164 | -102.4156336 | <https://gaia.inegi.org.mx/wscatgeo/v2/localidades/01008> |
  | `pabellon-de-hidalgo` | `010070030` | Pabellón de Hidalgo (URBANO, municipio de Rincón de Romos) | 22.1764161 | -102.3406153 | <https://gaia.inegi.org.mx/wscatgeo/v2/localidades/01007> |

  El servicio reporta como fuente estadística **INEGI, Censo de Población y Vivienda 2020** y periodo del Marco Geoestadístico **2015-06-01**. Se tomó el punto de la localidad (cabecera) y no un centroide de polígono municipal: es el dato puntual oficial que publica INEGI y coincide con las 5 localidades nombradas en la spec. No se inventó ninguna coordenada.
- **Seeds (t1):** `apps/api/src/database/seeds/{index.ts,municipios.ts,categorias.ts,usuarios.ts,pois-demo.ts}`. `municipios.ts` lee/valida el CSV (encabezado, 5 claves exactas, duplicados, números y caja de Aguascalientes), inserta con `ON CONFLICT (clave) DO UPDATE`; `categorias.ts` usa `ON CONFLICT (slug) DO UPDATE`; `usuarios.ts` crea `admin` y `sistema` con `ON CONFLICT (correo) DO NOTHING` (no reescribe contraseñas); `pois-demo.ts` siembra 12 POIs con prefijo `[DEMO]`, `verificado_en_campo=false`, `WHERE NOT EXISTS` por nombre, contacto `+520000000000`, costos 0–400 y horarios variados (domingo cerrado y 24 h). Todo el seed corre en una transacción.
- **Comando (t2):** script `"seed:dev": "tsx src/database/seeds/index.ts"` en `apps/api/package.json`. El bloqueo por `NODE_ENV=production` vive en `ejecutarSeed()` (no en el shell), por lo que aplica a CLI y a cualquier invocación programática y devuelve salida no-cero.
- **Pruebas (t3):** `apps/api/test/seeds-f1.e2e-spec.ts` (7 casos) ejecuta el seed **dos veces** sobre `trekko_test` y verifica 5 municipios (coordenadas del CSV y SRID 4326), 6 categorías, 1 admin (bcrypt costo 12 y contraseña verificada), 1 sistema sin login posible, 12 POIs `[DEMO]` con distribución 2–3 por municipio, idempotencia (sin duplicados, hash del admin intacto) y bloqueo en producción. El test borra solo los usuarios del seed y los POIs `[DEMO]` al iniciar.
- **Dependencia agregada:** `@types/bcrypt 6.0.0` como devDependency del api (`bcrypt@6` no incluye tipos y el typecheck strict fallaba con TS7016). No hay cambios de runtime.
- **Entorno local:** se definió `ADMIN_SEED_PASSWORD` con un valor aleatorio solo-dev en `apps/api/.env` (ignorado por git); no se versiona ni se documenta su valor.
- **Validación:** `seed:dev` en `trekko_dev` dos veces (primera: admin/sistema creados y 12 POIs insertados; segunda: existentes, 0 insertados); consultas directas confirman 5/6/2 usuarios/12 POIs, 0 verificados, 7 POIs cerrados en domingo, 3 abiertos 24 h, costos 0–400 y ambos hashes `$2b$12$`. Con `NODE_ENV=production`, `seed:dev` termina con exit code 1 y no toca la BD. `typecheck` ✔, `lint` ✔, `lint:arch` ✔ (74 módulos, 117 dependencias), `test` ✔ (**9 suites, 61 pruebas**) y `build` ✔.
- **Documentación:** `docs/DECISIONES.md` (DB03-01…08 + Pendientes), `docs/PROGRESO.md` (DB-03 🟨), `AGENTS.md` (estado, comandos y trampas), este registro.

## Motivo
- Ejecutar únicamente DB-03 con un commit por tarea, tras recibir autorización humana para obtener los centroides de la fuente oficial de INEGI y crear el test del seed.
- Las decisiones que la spec no detalla (nombre visible de `real-de-asientos`, idempotencia de `poi` sin clave natural, offsets sintéticos de los POIs demo, dependencia de tipos) quedan registradas en `docs/DECISIONES.md`.

## Archivos afectados
- `apps/api/src/database/seeds/{index.ts,municipios.ts,categorias.ts,usuarios.ts,pois-demo.ts}` (nuevos)
- `apps/api/src/database/seeds/data/municipios.csv` (nuevo; fuente INEGI)
- `apps/api/src/database/seeds/.gitkeep` (eliminado)
- `apps/api/package.json` (`seed:dev`, `@types/bcrypt`), `pnpm-lock.yaml`
- `apps/api/test/seeds-f1.e2e-spec.ts` (nuevo)
- `apps/api/.env` (local, no versionado: `ADMIN_SEED_PASSWORD` solo-dev)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 2 / BACK-01 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-01 tal cual, sin ajustes. `PROGRESO.md` pasa a 🟩 (revisado por Humano) y `main` se lleva a punta de `step/BACK-01` con fast-forward, replicando el cierre de DB-01.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md` (estado del monorepo), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 6 / BACK-02 (Módulo Auth y perfiles).**

## Qué se agregó o cambió
- **Contratos (solo auth):** `EstadoCuenta` en `packages/contracts/src/enums.ts` (1:1 con `estado_cuenta`), `ActualizarPerfilPeticion` y `PayloadAccessToken` en `tipos/auth.ts`. No se tocó ninguna otra forma del contrato.
- **Entidades y repositories:** `Usuario` (`hash_password` con `select:false`, enum arrays `rol_usuario[]`/`estado_cuenta`) y `RefreshToken`; `UsuarioRepository` (búsqueda con hash para login, alta con `ON CONFLICT (correo) DO NOTHING`, nombre, modo, roles) y `RefreshTokenRepository` (alta, búsqueda por hash, rotación atómica y revocación de familia). Todo el SQL vive en `repositories/`.
- **Tokens:** `TokenService` firma access HS256 con claims `{sub, roles, modo}` y TTL `JWT_ACCESS_TTL`; refresh opaco de 32 bytes base64url guardado solo como sha256, con familia por sesión y rotación transaccional. `JwtStrategy` + `JwtAuthGuard` reales; expirado → 401 `TOKEN_EXPIRADO`, inválido → 401 `NO_AUTENTICADO`, cuenta suspendida → 403 `CUENTA_SUSPENDIDA` (consulta BD por petición, B0102-06).
- **Throttle de login:** `common/guards/login-throttle.guard.ts` sobre el storage global de `@nestjs/throttler`, clave `sha256(IP + correo)` y ventana de 60 s con `LOGIN_THROTTLE_LIMIT` (5 por defecto).
- **Registro/login/refresh/logout:** `AuthService` + `UsuariosService` con DTOs de `CONTRATO_API_REST §4.1`; contraseña por bytes UTF-8 (8–72), correo normalizado, `aceptaAviso === true`, bcrypt con `BCRYPT_COST`, hash ficticio del mismo costo para igualar tiempos, 409 `CORREO_EN_USO` genérico, 401 `CREDENCIALES_INVALIDAS` idéntico para correo inexistente/contraseña mala y 403 `CUENTA_SUSPENDIDA` solo tras validar la contraseña. Reutilización de refresh revoca la familia completa.
- **Perfiles:** `GET /perfil`, `PATCH /perfil` (solo nombre) y `POST /perfil/modo` (solo roles poseídos) devuelven `UsuarioPublicoDto` (§4.1); `AuthService.otorgarRol/retirarRol` públicos, sin permitir `admin`, con coherencia de `modo_activo`.
- **Evento:** `auth.usuario.registrado` con `UsuarioRegistradoEvent`, emitido después de persistir la cuenta.
- **Swagger:** E-01…E-07 documentados con `RegisterDto`, `LoginDto`, `RefreshDto`, `ActualizarPerfilDto`, `CambiarModoDto`, `UsuarioPublicoDto`, `TokensAccesoDto` y `RespuestaAuthDto`.
- **Pruebas:** unitarias de la jerarquía de `RolesGuard`, del validador de contraseña por bytes, de `TokenService` (hash/familia/rotación fallida) y de `AuthService` (admin prohibido y 401 genérico); e2e `test/auth.e2e-spec.ts` con 14 casos (registro, duplicado, 7/73 bytes, login, credenciales, 429, expirado/basura, reutilización, logout, perfil, modo, jerarquía con `otorgarRol`, suspendida y Swagger). Se añadió `@Publico()` al controlador efímero de `test/validacion.e2e-spec.ts` (B0102-14).
- **Archivos extra al listado:** `dto/usuario-publico.dto.ts` y `dto/respuesta-auth.dto.ts` (B0102-15), necesarios para exportar el DTO público y los esquemas Swagger.
- **Sin dependencias nuevas** (`pnpm-lock.yaml` no cambia).

## Motivo
- Ejecutar únicamente BACK-02 con las seis decisiones críticas aprobadas por el humano: omitir Google (tarea 10), logout 204, refresh inválido 401 `NO_AUTENTICADO`, suspensión después de la contraseña, perfil `UsuarioResumen` §4.1 y validación del usuario/estado en BD por petición.
- Se corrigió un hallazgo de seguridad durante la implementación: el alta duplicada generaba un `INSERT` fallido y TypeORM registraba el hash bcrypt en sus parámetros de log. Ahora se comprueba el correo antes y se usa `ON CONFLICT (correo) DO NOTHING`; el test del duplicado ya no emite `query failed` ni el hash (B0102-12).

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ✔
- `corepack pnpm --filter api lint` ✔
- `corepack pnpm --filter api lint:arch` ✔ (100 módulos, 248 dependencias)
- `corepack pnpm --filter api test` ✔ (**14 suites, 90 pruebas**; incluye DB-01/02/03 y las nuevas de auth)
- `corepack pnpm --filter api build` ✔
- `node dist/main.js` arranca en :3000; `GET /health` 200; `GET /docs` 200 y `/docs-json` contiene `/auth/register|login|refresh|logout`, `/perfil`, `/perfil/modo` y los esquemas de auth.
- Flujo manual: registro 201 y login/perfil 200 sin `hashPassword` ni prefijo `$2b$` en las respuestas.
- **Tiempo de login:** 5 intentos con correo existente (media 0.7801 s) vs 5 con correo inexistente (media 0.7982 s) → **desviación 2.32 %** (criterio ±20 %).
- El 6.º intento de login con el mismo IP+correo en un minuto devolvió 429 `DEMASIADAS_PETICIONES`.
- Datos manuales de `trekko_dev` y datos `auth-e2e-*` de `trekko_test` eliminados; el servidor se detuvo al terminar.
- Incidencia de entorno: la primera corrida completa de `auth.e2e-spec.ts` se detuvo ~396 s en el caso de cuenta suspendida; al repetirla (dos veces, incluida la suite completa) terminó en ~33 s / 67 s sin cambios de código. Se atribuye a una pausa del entorno Windows/BD, no a un fallo reproducible.

## Archivos afectados
- `packages/contracts/src/enums.ts`, `packages/contracts/src/tipos/auth.ts`
- `apps/api/src/modules/auth/{auth.module.ts,index.ts}`, `controllers/{auth,perfil}.controller.ts`, `dto/{register,login,refresh,actualizar-perfil,cambiar-modo,usuario-publico,respuesta-auth}.dto.ts`, `services/{auth,token,usuarios}.service.ts`, `repositories/{usuario,refresh-token}.repository.ts`, `entities/{usuario,refresh-token}.entity.ts`, `strategies/jwt.strategy.ts`, `events/usuario-registrado.event.ts`
- `apps/api/src/common/guards/{jwt-auth.guard.ts,login-throttle.guard.ts}` y pruebas en `__tests__/`
- `apps/api/test/auth.e2e-spec.ts` (nuevo), `apps/api/test/validacion.e2e-spec.ts` (`@Publico()`)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---


## Fecha y Paso/Spec
**2026-11-24 — Paso 5 / DB-03 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó DB-03 tal cual, sin ajustes: destacó la obtención de coordenadas oficiales desde INEGI y la idempotencia probada de los seeds. `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `main` se lleva a punta de `step/DB-03` con fast-forward, replicando el cierre de DB-01, BACK-01, FRONT-01 y DB-02.
- `AGENTS.md` refleja DB-03 como aprobado y deja **BACK-02 (Auth y perfiles)** como siguiente paso, sin iniciarlo.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 6 / BACK-02 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-02 tal cual, destacando la seguridad de tokens, la igualdad de tiempos de login y las pruebas e2e. `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `main` se lleva a punta de `step/BACK-02` con fast-forward, replicando el cierre de DB-01, BACK-01, FRONT-01, DB-02 y DB-03.
- `AGENTS.md` refleja BACK-02 como aprobado y deja **BACK-03 (Catálogo y POIs)** como siguiente paso; la rama `step/BACK-03` se crea desde `main` y queda lista, sin iniciar su implementación.
- No hubo ajustes de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---



## Fecha y Paso/Spec
**2026-11-24 — Paso 7 / BACK-03 (Catálogo y POIs).**

## Qué se agregó o cambió
- **Contratos (`packages/contracts/src/tipos/pois.ts`):** `PoiDelta` (E-10 con `activo`/`actualizadoEn`), `PoiCatalogo`, `CategoriaPublica`, `MunicipioPublico`, `TipoGastoCategoria`, `PuntuacionPoiPeticion` y `AlternativasCercanasPeticion`. No se cambió ninguna forma existente de E-08/E-09.
- **Entidades y repositories (`modules/catalogo`):** `Categoria`, `Municipio` y `Poi` mapeadas al DDL de DB-02 (sin `synchronize`). `PoiRepository`, `CategoriaRepository` y `MunicipioRepository` concentran todo el SQL parametrizado. La cercanía usa `ST_DWithin`/`ST_Distance` sobre `ubicacion::geography` con `ST_MakePoint(lng, lat)`; `orden` se elige con `switch` y literales. E-10 ordena `updated_at ASC, id ASC` cuando hay delta. `PoiDetalle` hace un `LEFT JOIN negocio` solo para `{ id, nombre, verificado }`.
- **Servicios:** `HorarioService` (zona `America/Mexico_City`, excepciones por fecha local, `[abre,cierra)`, `24:00`, cruce de medianoche y `null` para horario desconocido), `EnlacesContactoService` (`wa.me`/`tel:` solo desde dígitos; `sitioWeb` solo http(s)) y `CatalogoService` con E-08…E-11 más la API pública de BACK-04/BACK-08.
- **DTO/controladores:** `PoiCercanosQueryDto` y `PoiListadoQueryDto` con validación estricta (lat/lng, radio 100–50000, limit 1–50, ISO 8601, `categoria` con patrón seguro y `orden` en lista blanca); DTO de Swagger para `PoiResumen`, `PoiDelta`, `PoiDetalle`, categorías y municipios. Rutas `GET /pois/cercanos`, `GET /pois`, `GET /pois/:id`, `GET /categorias`, `GET /municipios`.
- **Evento:** `events/suscripcion.listener.ts` escucha `anfitriones.suscripcion.activada`/`.vencida` con payload `{ negocioId }` y es la única vía que cambia `poi.destacado`. Los nombres de evento se exportan en `catalogo/index.ts` para BACK-05.
- **Pruebas:** unitarias de `HorarioService` (11 casos) y `EnlacesContactoService` (3); e2e `test/catalogo.e2e-spec.ts` (29 casos) con cercanía/orden/radio/filtros, `abiertoEn` con horario local y excepciones, paginación, inyección (`categoria=x'; DROP TABLE poi;--` ? 400), validaciones, ficha con enlaces/negocio, delta con inactivos, eventos, API pública, Swagger, rendimiento con 5 000 POIs (p95 < 1 s) y `EXPLAIN` con `idx_poi_ubicacion_geog`.
- **Corrección de tooling (fuera del listado del paso):** `.dependency-cruiser.cjs` usaba `'^apps/api/src/modules/\\$1/'`; dependency-cruiser compilaba `\catalogo` y no reconocía los imports internos de módulos que empiezan por `c`/`n`/`r`/`t`/`u`/`x`/`b`/`f`/`v`. Se cambió a `'^apps/api/src/modules/$1/'` (B0103-11). Sin este arreglo, `lint:arch` no podía pasar con `catalogo`.
- **Sin dependencias nuevas:** `pnpm-lock.yaml` no cambió.

## Motivo
- Ejecutar únicamente BACK-03 con las decisiones aprobadas por el humano (preguntas 1–9 y detalles menores). No se implementó ningún endpoint de BACK-05 (`/admin/*`) ni de BACK-04; la API pública queda lista para que esos pasos la consuman.

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ?
- `corepack pnpm --filter api lint` ?
- `corepack pnpm --filter api lint:arch` ? (119 módulos, 327 dependencias)
- `corepack pnpm --filter api test` ? (**17 suites, 133 pruebas**; incluye DB-01/02/03, BACK-01/02 y BACK-03)
- `corepack pnpm --filter api build` ?
- `node dist/main.js` arranca en :3000: `GET /health` 200; flujo registro ? `GET /categorias` (6), `GET /municipios` (5), `GET /pois` (12 demo), `GET /pois/cercanos` (3 a 847 m), `GET /pois/:id` (reseñas 0 y enlaces `wa.me`/`tel:`) y `/docs-json` con `/pois/cercanos` y `PoiDeltaDto`. Usuario y datos manuales eliminados; servidor detenido.
- Rendimiento local con 5 000 POIs: peticiones de ~75–127 ms (p95 muy por debajo de 1 s); `EXPLAIN` usa `idx_poi_ubicacion_geog`.

## Observaciones
- Durante la sesión aparecieron **sin seguimiento** `docs/specs/FRONT/FRONT-10…`, `FRONT-11…` y `docs/specs/QA/`. No se tocaron ni se incluyeron en esta rama; se revisarán al llegar a esos pasos.
- El aviso de `git` sobre finales de línea (LF ? CRLF) es del entorno Windows y no altera el contenido.

## Archivos afectados
- `packages/contracts/src/tipos/pois.ts`
- `apps/api/src/modules/catalogo/{catalogo.module.ts,index.ts}` y `controllers/{poi,catalogo-referencias}.controller.ts`, `dto/{poi-cercanos.query,poi-listado.query,poi-resumen,poi-detalle,catalogo-referencias}.dto.ts`, `entities/{poi,categoria,municipio}.entity.ts`, `repositories/{poi,categoria,municipio}.repository.ts`, `services/{catalogo,horario,enlaces-contacto}.service.ts`, `services/__tests__/{horario,enlaces-contacto}.service.spec.ts`, `events/suscripcion.listener.ts`
- `apps/api/test/catalogo.e2e-spec.ts`
- `.dependency-cruiser.cjs` (B0103-11)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 7 / BACK-03 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-03 tal cual, sin ajustes. `docs/PROGRESO.md` pasa a ?? (revisado por Humano) y `main` se lleva a punta de `step/BACK-03` con fast-forward, replicando el cierre de DB-01, BACK-01, FRONT-01, DB-02, DB-03 y BACK-02.
- `AGENTS.md` refleja BACK-03 como aprobado y deja **BACK-05 (Portal de anfitriones)** como siguiente paso; la rama `step/BACK-05` se crea desde `main` y queda lista, sin iniciar su implementación.
- No hubo ajustes de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana ? registro ? merge ? recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---
## Fecha y Paso/Spec
**2026-11-24 — Paso 8 / BACK-05 (Portal de anfitriones: panel interno y suscripción).**

## Qué se agregó o cambió
- **Contratos y configuración (tarea base):** `packages/contracts/src/tipos/anfitriones.ts` con `ContactoNegocio`, `NegocioAdmin`, `CrearNegocioPeticion`, `ActualizarNegocioPeticion`, `ActualizarNegocioPropioPeticion`, `SuscripcionAdmin`, `WebhookPagoPeticion`, `PlanVigente`, `CrearPoiAdminPeticion`, `ActualizarPoiAdminPeticion` y `PoiAdmin`; `PATRON_TELEFONO_E164` en `tipos/comunes.ts`. Variables nuevas `POI_BBOX_*` (con `POI_BBOX_POR_DEFECTO` exportado) en `env.schema.ts`, `configuration.ts`, `.env.example` y `.env` local.
- **Cuerpo crudo (tarea base):** `main.ts` y `test/crear-app.ts` usan `bodyParser: false` + `express.json({ limit: '1mb', verify })` para que E-22 verifique la firma sobre el cuerpo crudo. `express@5.2.1` pasa a dependencia directa del api. Pino redacta `x-pasarela-firma`.
- **t1 — Negocios (A-01):** entidades `Negocio`/`Suscripcion`, `NegocioRepository`, `SuscripcionRepository`, `AnfitrionesService` (fachada `obtenerPlan`, `esPropietario`), `NegociosService`, `AdminNegociosController` con `POST/PATCH /admin/negocios` (`@Roles('admin')`). `propietarioId` opcional; se valida el usuario y se otorga `anfitrion` si falta. Bitácora Pino con `adminId`.
- **t2 — POIs administrables (A-02):** `AdminPoiController` (`POST/PATCH/DELETE /admin/pois`), `AdminCatalogoService`, validación de categoría/municipio/negocio, caja geográfica configurable, horario §4.2 con validador propio, `destacado` fuera del DTO y baja lógica. Métodos nuevos en `PoiRepository` (incluye transacción de lote e idempotencia).
- **t3 — Importador CSV:** `cli/import-pois.command.ts` + `cli/csv.ts`, script `cli:import-pois`, 12 columnas exactas, validación fila por fila, errores con línea, todo-o-nada en una transacción, `--dry-run`, idempotencia por `(nombre, municipio, ST_Equals(ubicación))`, `horario_json` vacío → `{}`.
- **t4 — Pasarela:** `PasarelaPagoPort`, `pasarela.factory.ts`, `StubAdapter` (URL local fija y HMAC) y `MercadoPagoAdapter` (host fijo `api.mercadopago.com`). `PASARELA=stub` o `mercadopago` sin token → stub con warning; proveedor desconocido falla al arrancar.
- **t5 — Suscripciones (A-03/A-04):** `SuscripcionesService`, `POST /admin/negocios/:id/suscripciones`, `POST /admin/suscripciones/:id/activar|cancelar`, eventos `SuscripcionActivadaEvent`/`SuscripcionVencidaEvent` con `{ negocioId }` tras el commit. Una sola activa/pendiente (409), activación idempotente, cancelación emite `.vencida`.
- **t6 — Webhook E-22:** `PagosWebhookController` `@Publico()` con `X-Pasarela-Firma`, cuerpo `{ referenciaPasarela, estadoPago }`, 401 por firma inválida, 400 > 100 KB, 200 idempotente, sin efecto para `pendiente`/`rechazado`/referencia desconocida.
- **t7 — Job diario:** `SuscripcionVencimientoJob` con `@Cron('10 0 * * *', { timeZone: 'America/Mexico_City' })`, marca vencidas y emite `.vencida`; método `ejecutar()` reutilizado por la prueba.
- **t8 — E-21:** `NegociosController` `PATCH /negocios/:id` `@Roles('anfitrion')` + propiedad; solo `nombre` y `contacto`; no-dueño/inexistente → 404; cambio de categoría → 400 por whitelist.
- **t9 — Pruebas:** unitarias de firma HMAC, `fechaHoy`, `AnfitrionesService` y nombres de eventos; e2e `test/anfitriones.e2e-spec.ts` (30 casos) con A-01…A-04, E-21, E-22, alta de POI, 403 de explorador, importador de 300 filas + bueno/malo/seco, activación → destacado por evento, vencimiento → sin destacado, webhook válido/inválido/repetido, doble activa 409 y Swagger.
- **Correcciones detectadas durante la implementación:** TypeORM devuelve `[filas, afectadas]` en `UPDATE … RETURNING` (se corrigió en los repositorios nuevos y en `actualizarDestacadoPorNegocio`, que arrastraba el mismo error de BACK-03); las columnas `date` se proyectan con `::text` para no salir como ISO; la CLI no usa el contenedor de Nest porque `tsx`/esbuild no emite `design:paramtypes`.
- **Documentación:** `docs/DECISIONES.md` (B0105-01…16), `docs/PROGRESO.md` (BACK-05 🟨), `AGENTS.md` (estado y trampas), este registro.

## Motivo
- Ejecutar únicamente BACK-05 con las decisiones aprobadas por el humano (P1–P8 y detalles menores). No se implementó ningún endpoint de BACK-07 ni de Fase 2.

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ✔
- `corepack pnpm --filter api lint` ✔
- `corepack pnpm --filter api lint:arch` ✔ (162 módulos, 519 dependencias)
- `corepack pnpm --filter api test` ✔ (**22 suites, 177 pruebas**; incluye DB-01/02/03, BACK-01/02/03 y BACK-05)
- `corepack pnpm --filter api build` ✔
- `node dist/main.js` arranca en :3000; `GET /health` 200; `/docs-json` contiene `/admin/negocios`, `/admin/negocios/{id}`, `/admin/pois`, `/admin/pois/{id}`, `/admin/negocios/{id}/suscripciones`, `/admin/suscripciones/{id}/activar|cancelar`, `/negocios/{id}` y `/pagos/webhook`.
- CLI manual en `trekko_dev`: `--dry-run` reporta 2 filas válidas sin escribir; importación real inserta 2; repetición reporta 0 insertadas/2 existentes; un CSV con categoría desconocida aborta con exit code 1 y la línea exacta. Las filas `[CLI-TEST-BACK05]` se eliminaron después.
- Servidor detenido al terminar. Los warnings de arranque (`PASARELA_WEBHOOK_SECRET` vacío → webhooks 401 y `mercadopago` sin token → stub) son los esperados en dev (B0105-08).

## Observaciones
- `PASARELA=mercadopago` con token/secreto vacíos en `.env` hace que dev/test usen el stub y rechacen webhooks; producción debe definir ambos valores.
- Persisten sin seguimiento `docs/specs/FRONT/FRONT-10`, `FRONT-11` y `docs/specs/QA/`; no se tocaron.
- El aviso de `git` sobre LF → CRLF es del entorno Windows y no altera el contenido.

## Archivos afectados
- `packages/contracts/src/tipos/anfitriones.ts` (nuevo), `packages/contracts/src/tipos/comunes.ts`, `packages/contracts/src/index.ts`
- `apps/api/src/config/{env.schema,configuration}.ts`, `apps/api/.env.example`, `apps/api/.env` (local, no versionado)
- `apps/api/src/main.ts`, `apps/api/src/app.module.ts`, `apps/api/test/crear-app.ts`, `apps/api/package.json`
- `apps/api/src/modules/anfitriones/**` (entidades, repositorios, servicios, controladores, DTOs, pasarela, eventos, pruebas)
- `apps/api/src/modules/catalogo/{admin-catalogo.factory.ts, controllers/admin-poi.controller.ts, services/admin-catalogo.service.ts, repositories/poi.repository.ts, dto/{horario,crear-poi-admin,actualizar-poi-admin,poi-admin}.dto.ts, catalogo.module.ts, index.ts}`
- `apps/api/src/modules/auth/index.ts`
- `apps/api/src/cli/{import-pois.command.ts,csv.ts}`
- `apps/api/test/anfitriones.e2e-spec.ts` (nuevo)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---
## Fecha y Paso/Spec
**2026-11-24 — Paso 8 / BACK-05 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-05 tal cual, sin ajustes, destacando el bounding box oficial de INEGI, el importador CSV transaccional, el webhook HMAC y la corrección del `UPDATE … RETURNING` de TypeORM.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano), se actualizan las decisiones B0105-01…16 a “Aprobado por el humano” y `main` se lleva a punta de `step/BACK-05` con fast-forward.
- Se crea `step/BACK-07` desde `main` y queda lista para iniciar el siguiente paso, sin implementarlo.
- `AGENTS.md` refleja BACK-05 aprobado y BACK-07 como siguiente paso.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

---
## Fecha y Paso/Spec
**2026-11-24 — Paso 9 / BACK-07 (Seguridad transversal, observabilidad, Docker, CI/CD y respaldos).**

## Qué se agregó o cambió
- **t1 — Dockerfile multi-etapa (`apps/api/Dockerfile` + `.dockerignore`):** build con `node:24.22.0-bookworm-slim` y pnpm 10.34.9; etapa de dependencias `--prod --filter api...`; runtime no-root (`node`), sin `src`/`test`/`.env`, con `tini`, `EXPOSE 3000` y `HEALTHCHECK` real a `/health`. Se documenta que `pnpm deploy --legacy` dejaba enlaces absolutos al workspace y por eso se copia el árbol de dependencias relativo.
- **t2 — Compose de producción (`infra/docker/docker-compose.prod.yml`):** servicios `db`, `api`, `nginx` y `certbot`; red interna `trekko_interna`; solo Nginx publica 80/443; la BD no publica puertos; api `expose 3000`, `read_only`, `tmpfs /tmp` y `no-new-privileges`; volúmenes nombrados; secretos por `.env` (`.env.prod.example` versionado, `.env` ignorado).
- **t2/t9 — Roles de BD:** `infra/docker/initdb-prod/01-extensiones-y-roles.sh` crea `trekko_owner` (DDL/migraciones) y `trekko_app` (solo DML), con extensiones y permisos por defecto. `DATABASE_URL` usa el rol app y `MIGRATION_DATABASE_URL` el owner.
- **t3 — Nginx:** `infra/nginx/trekko.conf` como plantilla `${DOMAIN}` (envsubst): TLS 1.2/1.3, HSTS, CSP, `server_tokens off`, cuerpo 1 MB, `X-Forwarded-*`, `/health` sin access log y upgrade `/ws`. `infra/nginx/default.conf` vacío evita que el server por defecto capture `localhost` en staging. `infra/scripts/generar-certificado-staging.sh` genera el autofirmado con Docker/OpenSSL.
- **t4 — CI/CD:** `ci.yml` añade `pnpm audit --prod --audit-level high`, gitleaks con `infra/gitleaks.toml` (historial completo) y un job de build Docker. `deploy.yml` (nuevo) se dispara con `workflow_run` solo si CI terminó en verde sobre `main`, publica la imagen `ghcr.io/<repo>/api:<sha>`, la firma con cosign keyless y despliega por SSH con `infra/scripts/deploy.sh` (rollback automático si el `HEALTHCHECK` no llega a healthy).
- **t5 — Respaldos:** `infra/scripts/backup.sh` (`pg_dump --format=custom` + AES-256-CBC/PBKDF2, retención 7 días, `.sha256`) y `restore-test.sh` (restaura en BD temporal, verifica PostGIS y conteos, limpia). Funcionan en Linux y Windows (OpenSSL nativo o contenedor). Documentado en `infra/README.md`.
- **t6 — Observabilidad:** `AuditoriaInterceptor` registra `auth.login_fallido` (requestId, IP, hash truncado del correo) y `admin.accion`/`admin.accion_fallida` (usuarioId, método, ruta, status). `TypeOrmLoggerRedactado` omite parámetros SQL en errores. Pino ya redactaba Authorization/cookies/contraseña/refresh/firma.
- **t7 — Endurecimiento:** `main.ts` añade `.addBearerAuth()`, desactiva `x-powered-by` y desactiva el HSTS de helmet para que HSTS/CSP/Permissions-Policy los ponga Nginx (sin duplicados). `test/crear-app.ts` replica helmet, `x-powered-by` e interceptor de auditoría. Se verificó Swagger con seguridad bearer, `/docs` 404 en producción, CORS estricto, errores sin stack y puertos 5432/3000 cerrados.
- **t8 — OWASP:** `apps/api/test/seguridad.e2e-spec.ts` (25 pruebas) cubre A01–A10 con datos propios y limpieza. Reporte en `qa/reporte-owasp-2026-11-24.md`; evidencia de respaldo en `qa/evidencia-respaldo-2026-11-24.md`.
- **t9 — k6:** `infra/k6/pois-cercanos.js` (50 VUs, 2 min, p95 < 1 s, < 1 % de fallos) y `infra/scripts/prueba-carga-k6.sh` (BD temporal `trekko_k6`, 300 POIs `[K6]`, API desde la imagen de producción, limpieza). Como el catálogo exige JWT, `setup()` hace registro/login efímero. Evidencia en `qa/evidencia-k6-2026-11-24.md`.
- **t10 — Entrypoint:** `infra/docker/entrypoint.api.sh` aplica migraciones compiladas con `MIGRATION_DATABASE_URL` y arranca `node dist/main.js`; `RUN_MIGRATIONS=false` lo omite.
- **Documentación:** `infra/README.md` (despliegue, TLS/Certbot, respaldos, cron, roles, firewall, rotación, pendientes), `docs/DECISIONES.md` (B0107-01…20 + Pendientes), `docs/PROGRESO.md` (BACK-07 🟨), este registro. `AGENTS.md` se actualizará al aprobar.
- **Incidencias y ajustes registrados:** Compose recorta el signo en `${VAR:--102.874177}` → los `POI_BBOX_*` son obligatorios desde `.env` (B0107-19); el `default.conf` de Nginx capturaba `localhost` → se monta vacío; `.env.prod.example` quedaba ignorado por `.env.*` → se des-ignora; OpenSSL nativo de Git Bash no entiende `/tmp` → se convierte la ruta y se usan stdin/stdout; k6 sin token devolvía 401 → `setup()` autentica; `infra/docker/.env` y certificados autofirmados quedan ignorados por git.

## Motivo
- Ejecutar únicamente BACK-07 con las decisiones aprobadas por el humano (puntos 1–10 y detalles menores). No se implementó FRONT-02 ni ningún paso de Fase 2.
- Cerrar los criterios de aceptación de BACK-07 con evidencia reproducible: compose con TLS (autofirmado local), respaldo cifrado restaurado, CI con gate de auditoría, reporte OWASP sin críticos/altos, k6 p95 < 1 s y puertos correctos.

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ✔
- `corepack pnpm --filter api lint` ✔
- `corepack pnpm --filter api lint:arch` ✔ (164 módulos, 527 dependencias)
- `corepack pnpm --filter api test` ✔ (**23 suites, 202 pruebas**; incluye las 25 de seguridad)
- `corepack pnpm --filter api build` ✔ (`dist/main.js` y `dist/database/data-source.js`)
- `docker build -f apps/api/Dockerfile -t trekko-api:back07 .` ✔; contenedor `healthy` y `/health` 200 con la imagen final.
- `docker compose -f infra/docker/docker-compose.prod.yml up -d --build` ✔ (TLS autofirmado en `localhost`): HTTP→HTTPS 301, `/health` 200, `/docs` 404, HSTS/CSP/Permissions-Policy, sin `X-Powered-By`; `nginx` y `api` healthy; `trekko_app` no puede crear tablas y sí consulta `migrations`.
- `backup.sh` + `restore-test.sh` ✔: dump cifrado de 32 592 bytes + `.sha256`, restauración en BD temporal con PostGIS 3.7 y conteos idénticos por tabla.
- `verificar-gate-audit.sh` ✔: el gate falla con `lodash@4.17.20` high; `pnpm audit --prod --audit-level high` sobre el repo da 0 high/critical (4 moderadas de `glob`).
- `gitleaks` con `infra/gitleaks.toml` ✔: sin hallazgos (allowlist solo de credenciales de prueba/placeholders).
- `testssl.sh` contra Nginx ✔: SSLv2/SSLv3/TLS 1.0/TLS 1.1 no ofrecidos; TLS 1.2/1.3 ofrecidos.
- `nmap` ✔: en el contenedor Nginx solo 80/443; en el host, con la BD dev detenida, solo 80/443 (22 cerrado en local; en VPS se abre para SSH).
- `prueba-carga-k6.sh` ✔: 312 POIs (300 `[K6]` + 12 demo), 50 VUs/2 min, 11 637 peticiones, **p95 33.62 ms**, **0 % de fallos**.
- Swagger con `.addBearerAuth()` ✔: `/docs-json` expone `components.securitySchemes.bearer` y 21 rutas; `/docs` 200 en desarrollo.
- CI/CD **sin ejecutar**: el repositorio no tiene remoto ni VPS; se validaron el build Docker, el compose y los scripts localmente.

## Observaciones
- `docs/specs/QA/`, `FRONT-10` y `FRONT-11` siguen **sin seguimiento de git**; no se tocaron. El reporte OWASP se guardó en `qa/` (raíz), como pide BACK-07.
- Los certificados autofirmados (`infra/nginx/certs/`), `infra/docker/.env` y `.deploy/` están ignorados por git.
- Persisten pendientes operativos documentados: Redis para throttle multi-instancia, firma real de Mercado Pago, job de limpieza de refresh tokens, throttle dedicado del webhook y ejecución real de CI/CD/TLS/uptime en el VPS.

## Archivos afectados
- `.dockerignore`, `.gitignore`
- `apps/api/Dockerfile`
- `apps/api/src/main.ts`, `apps/api/src/app.module.ts`, `apps/api/src/common/interceptors/auditoria.interceptor.ts` (nuevo), `apps/api/src/common/logging/typeorm-logger.ts` (nuevo)
- `apps/api/test/crear-app.ts`, `apps/api/test/seguridad.e2e-spec.ts` (nuevo)
- `.github/workflows/ci.yml`, `.github/workflows/deploy.yml` (nuevo)
- `infra/docker/docker-compose.prod.yml`, `infra/docker/.env.prod.example`, `infra/docker/entrypoint.api.sh`, `infra/docker/initdb-prod/01-extensiones-y-roles.sh` (nuevos)
- `infra/nginx/trekko.conf`, `infra/nginx/default.conf` (nuevos)
- `infra/scripts/{backup,restore-test,deploy,generar-certificado-staging,verificar-gate-audit,prueba-carga-k6,verificar-puertos}.sh` (nuevos)
- `infra/k6/pois-cercanos.js` (nuevo), `infra/gitleaks.toml` (nuevo), `infra/README.md` (nuevo)
- `qa/reporte-owasp-2026-11-24.md`, `qa/evidencia-respaldo-2026-11-24.md`, `qa/evidencia-k6-2026-11-24.md` (nuevos)
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---
### Actualización de la validación (misma fecha)
- Se añadió una prueba de la redacción de hashes bcrypt en `TypeOrmLoggerRedactado` dentro de `seguridad.e2e-spec.ts`.
- Recuentos finales: **26 pruebas de seguridad** y **203 pruebas totales** (23 suites). `typecheck`, `lint`, `lint:arch`, `test` y `build` se repitieron en verde tras el cambio.
---
## Fecha y Paso/Spec
**2026-11-24 — Paso 9 / BACK-07 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-07 tal cual, destacando las pruebas de carga k6, los respaldos cifrados, el endurecimiento de Docker/Nginx y la auditoría OWASP.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y las decisiones B0107-01…20 a “Aprobado por el humano”.
- `main` se lleva a punta de `step/BACK-07` con fast-forward.
- Se crea `step/FRONT-02` desde `main` y queda lista, sin iniciar su implementación.
- `AGENTS.md` refleja BACK-07 aprobado y FRONT-02 como siguiente paso.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 10 / FRONT-02 (Capa de datos: API, sesión, WatermelonDB y sync).**

## Qué se agregó o cambió
- **Dependencias (pinned exactas):** `@nozbe/watermelondb@0.28.0`, `expo-secure-store@58.0.3`, `expo-crypto@58.0.8`, `@react-native-community/netinfo@12.0.1`, `zustand@5.1.0` y `@trekko/contracts@workspace:*`. **Sin** AsyncStorage (prohibido para tokens), **sin** axios (se usa `fetch`), **sin** `@nozbe/with-observables` (solo lo necesitará la UI reactiva de FRONT-04+).
- **Parche nativo de WatermelonDB para RN 0.88 (F0202-01):** `patches/@nozbe__watermelondb@0.28.0.patch` registrado en `pnpm-workspace.yaml` (`patchedDependencies`). Corrige iOS (`JSIInstaller.h/.mm`, `WMDatabaseBridge.m`: `RCTCxxBridge *` → `RCTBridge *` + categoría `-runtime`) y Android (`native/android/build.gradle`: `buildFeatures { buildConfig true }`). El adaptador usa `jsi: false` (puente async estable; el JSI síncrono no está verificado en RN 0.88).
- **t1 Config:** `core/config/env.ts` — URL base desde `EXPO_PUBLIC_API_URL`; HTTPS obligatorio salvo `__DEV__` (fallback `http://localhost:3000` en dev).
- **t2 Sesión:** `core/auth/almacen-seguro.ts` (adaptador de SecureStore) + `core/auth/sesion.store.ts` (tokens solo en SecureStore + caché en memoria; `usuario/roles/modoActivo` en Zustand; `restaurarSesion` sin red, `guardarSesion`, `aplicarTokens`, `cerrarSesion`, `obtenerAccess/RefreshToken`).
- **t3 Cliente API:** `core/api/cliente.ts` (`ClienteApi` con `Fetcher`/`RespuestaHttp` inyectables, refresh con mutex de un solo `POST /auth/refresh`, reintento una vez solo ante `TOKEN_EXPIRADO`, timeout 15 s vía `AbortController`, mapeo a `ErrorApi`) y `core/api/error-api.ts` (`ErrorApi` + `esErrorDeRed`; `statusCode 0` = error local transitorio).
- **t4 WatermelonDB:** `core/db/schema.ts` (9 tablas), `core/db/migraciones.ts` (`schemaMigrations({ migrations: [] })`, versión 1), `core/db/database.ts` (`SQLiteAdapter({ jsi: false })`), 9 modelos en `core/db/modelos/` (con `static override table` y `@json` con sanitizador identidad).
- **t5 Repositorios:** `core/db/repositorios/` con `PoiLocalRepo`, `CatalogoLocalRepo`, `ColaSyncRepo`, `ItinerarioLocalRepo` y `MetaSyncRepo` (extra, F0202-05) — única puerta de entrada a WatermelonDB.
- **t6 Conectividad:** `core/conectividad/use-conectividad.ts` (`useConectividad()` + `alRecuperarSenial()`).
- **t7 Motor sync:** `core/sync/sync.service.ts` (`SyncService` con puertos inyectables: pull de `/municipios` + `/categorias` (reemplazo) y `/pois?actualizadoDesde` (delta paginado, `activo:false` borra, marca máxima); push de `cola_sync` (≤ 100) a `POST /sync` con estados por `opId`; candado de una promesa; backoff 2 s…5 min) y `core/sync/index.ts` (singleton). `features/catalogo/services/catalogo.service.ts` (seam offline-first para FRONT-04).
- **Pruebas (t8):** 5 suites nuevas — `cliente.refresh.test.ts` (refresh concurrente → 1 solo refresh; refresh falla → cierra sesión), `sync.pull.test.ts` (upsert/borrado + avance de marca + delta incremental), `sync.push.test.ts` (respuesta mixta ok/duplicada/rechazada), `sync.reintento.test.ts` (reintento de red conserva `opId`), `sync.candado.test.ts` (una promesa compartida + liberación). Fakes en `test/helpers/fakes-sync.ts`.
- **Toolchain (archivos extra, registrados):** `apps/mobile/tsconfig.json` (`experimentalDecorators: true`), `apps/mobile/package.json` (deps + scripts), `pnpm-workspace.yaml` (`patchedDependencies`), `patches/`, `.github/workflows/ci.yml` (el job `mobile` compila `@trekko/contracts` antes de `typecheck`, F0202-12).

## Motivo
- Ejecutar únicamente FRONT-02 con las decisiones aprobadas por el humano (P1-A, P2-A, P3-A, P4). La única decisión crítica (WatermelonDB vs RN 0.88) quedó resuelta con el parche nativo + `jsi: false`.
- Detalles técnicos menores resueltos y registrados: `experimentalDecorators` + `static override table`, columnas de tiempo en epoch ms, PK string para catálogos, `ErrorApi.statusCode 0`, `fetch` sin axios, UUID v4 con `expo-crypto`, y la compilación previa de contratos para el `typecheck` móvil.

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✔
- `corepack pnpm --filter mobile lint` ✔ (0 errores, 0 warnings)
- `corepack pnpm --filter mobile test` ✔ (**18 suites, 73 pruebas**; 61 de FRONT-01 + 12 nuevas de FRONT-02)
- `corepack pnpm --filter mobile exec expo export --platform ios --platform android` ✔ (bundle 2.9 MB; Metro resuelve WatermelonDB, contratos, SecureStore, NetInfo, Zustand, expo-crypto y los decoradores legacy)
- `corepack pnpm --filter mobile exec expo prebuild --platform android --no-install` ✔ (autolinking nativo correcto)
- El build físico (iPhone/dev build) queda **pendiente de entorno** (Mac/EAS): no hay Xcode en Windows y el dev build Android de FRONT-01 ya estaba bloqueado por la ruta con espacios (F0101-19).

## Observaciones
- El parche de WatermelonDB corrige la compilación pero el **camino JSI síncrono sigue sin verificar en RN 0.88** (el reporter del issue #1969 solo confirmó que compila con `jsi: false`). Por eso se usa el puente async.
- `docs/specs/QA/`, `FRONT-10` y `FRONT-11` siguen **sin seguimiento de git**; no se tocaron.

## Archivos afectados
- `apps/mobile/package.json`, `apps/mobile/tsconfig.json`
- `apps/mobile/src/core/config/env.ts` (nuevo)
- `apps/mobile/src/core/auth/{almacen-seguro,sesion.store}.ts` (nuevos)
- `apps/mobile/src/core/api/{cliente,error-api,index}.ts` (nuevos)
- `apps/mobile/src/core/db/{schema,migraciones,database,index}.ts` (nuevos), `core/db/modelos/*` (9 modelos + `comunes.ts` + `ruta.types.ts`), `core/db/repositorios/*` (5 repos + `index.ts`)
- `apps/mobile/src/core/conectividad/use-conectividad.ts` (nuevo)
- `apps/mobile/src/core/sync/{sync.service,index}.ts` (nuevos)
- `apps/mobile/src/features/catalogo/services/catalogo.service.ts` (nuevo)
- `apps/mobile/src/core/api/__tests__/cliente.refresh.test.ts`, `apps/mobile/src/core/sync/__tests__/{sync.pull,sync.push,sync.reintento,sync.candado}.test.ts`, `apps/mobile/test/helpers/fakes-sync.ts` (nuevos)
- `apps/mobile/src/core/{api,auth,config,conectividad,db,sync}/.gitkeep` y `src/features/.gitkeep` (eliminados)
- `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `patches/@nozbe__watermelondb@0.28.0.patch` (nuevo)
- `.github/workflows/ci.yml`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 10 / FRONT-02 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-02 tal cual, destacando la resolución del parche nativo de WatermelonDB, el mutex de refresh y las 73 pruebas en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y las decisiones F0202-01…12 quedan "Aprobado por el humano".
- `main` se lleva a punta de `step/FRONT-02` con fast-forward.
- Se crea `step/FRONT-03` desde `main` y queda lista, sin iniciar su implementación.
- `AGENTS.md` refleja FRONT-02 aprobado y FRONT-03 como siguiente paso.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 11 / FRONT-03 (Pantallas de autenticación).**

## Qué se agregó o cambió
- **i18n (`core/i18n/es.ts`, extra autorizado):** grupos `auth.{comun,login,registro,aviso,errores}`, textos de `perfil.cerrarSesion*` y `VERSION_AVISO_PRIVACIDAD`. Cero literales en JSX; el aviso de privacidad queda como borrador editable por legal (ubicación solo durante el uso y anonimización a terceros).
- **`Campo` (extra autorizado):** props opcionales `tipoTeclado`, `autoCompletar`, `tipoContenido` y `accion` (botón "mostrar contraseña" con área táctil y `accessibilityState.selected`). El contenedor pasa a ser la caja con borde para alojar la acción; las 3 pruebas de FRONT-01 siguen intactas.
- **Repositorios locales (extra autorizado):** `ItinerarioLocalRepo.eliminarTodos()` (itinerarios + paradas) y `ColaSyncRepo.limpiar()`. Son la única puerta de entrada a WatermelonDB para el logout.
- **Feature `auth`:**
  - `types.ts`: rutas, teclados, autocompletado, roles de accesibilidad, testIDs y tipos de formulario.
  - `validacion.ts`: correo, nombre 2–80, contraseña ≥ 8 caracteres y ≤ 72 bytes (contador UTF-8 propio), aviso obligatorio y `hayErrores`.
  - `services/auth.service.ts`: único archivo que llama E-01/E-02/E-04; guarda sesión con el store de FRONT-02; logout best-effort + purga local.
  - `services/errores-auth.ts`: mapeo 400/401/403/409/429/red a mensajes de UI.
  - `hooks/useLogin.ts`, `hooks/useRegistro.ts`: validación previa, `enviando`, guardia contra doble toque (ref) y reintento.
  - `hooks/useSesion.ts`: `useSesion()` (estado + logout) y `useArranqueSesion()` (restauración, guardia y sync F0202-10).
  - `components/CasillaAviso.tsx`, `FormularioLogin.tsx`, `FormularioRegistro.tsx` (checkbox local con rol `checkbox`, errores con `accessibilityLiveRegion`).
- **Pantallas:** `app/(auth)/login.tsx`, `registro.tsx`, `aviso-privacidad.tsx`; `app/_layout.tsx` con hidratación (`Cargando`) y guardia; `app/(tabs)/perfil.tsx` con cierre de sesión.
- **Pruebas (8 suites nuevas / 43 pruebas):** validaciones (incl. 72 bytes multibyte), servicio (registro/login/logout best-effort y purga), mapeo de errores, `useLogin` (401 genérico, red reintentable, doble toque), guardia/sync/restauración, formularios (teclado, mostrar contraseña, aviso obligatorio + live region) y logout en Perfil.
- **Herramientas de prueba (extras registrados):** `test/configurar-pruebas.ts` sustituye la instancia de `database` porque Jest no tiene el puente nativo de WatermelonDB; `eslint.config.mjs` desactiva `import/first` y `no-restricted-imports` únicamente en archivos de prueba (las fábricas de `jest.mock` lo necesitan y las pruebas construyen `ErrorApi` real). Ambos quedan registrados en F0303-12.

## Motivo
- Ejecutar únicamente FRONT-03 con las recomendaciones aprobadas (puntos 1–9, Google omitido por B0102-01). Sin cambios en el API ni en contratos.
- Decisiones que la spec no definía: sesión automática tras registro, mensaje de cuenta suspendida, alcance del borrado local, guardia imperativa, cableado de sync y manejo de `400` por campo (F0303-01…12).

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✔
- `corepack pnpm --filter mobile lint` ✔ (0 errores, 0 warnings)
- `corepack pnpm --filter mobile test` ✔ (**26 suites, 116 pruebas**; 73 previas + 43 de FRONT-03)
- `corepack pnpm exec expo export --platform android` ✔ (bundle 3.4 MB; Metro resuelve las rutas de `(auth)`)
- Flujo real contra el API en device: **pendiente de entorno** (F0101-19: no hay dev build en esta máquina). El servicio y la guardia se validan con dobles y los tipos contra `RespuestaAuth`.

## Archivos afectados
- `apps/mobile/src/core/i18n/es.ts`, `apps/mobile/src/core/db/repositorios/{itinerario-local,cola-sync}.repo.ts`, `apps/mobile/src/shared/ui/campo.tsx` (extras autorizados)
- `apps/mobile/src/features/auth/{types.ts,validacion.ts}`, `services/{auth.service.ts,errores-auth.ts}`, `hooks/{useLogin.ts,useRegistro.ts,useSesion.ts}`, `components/{CasillaAviso.tsx,FormularioLogin.tsx,FormularioRegistro.tsx}`
- `apps/mobile/src/features/auth/**/__tests__/*` (8 suites)
- `apps/mobile/app/(auth)/{login.tsx,registro.tsx,aviso-privacidad.tsx}`, `apps/mobile/app/_layout.tsx`, `apps/mobile/app/(tabs)/perfil.tsx`
- `apps/mobile/test/configurar-pruebas.ts`, `apps/mobile/eslint.config.mjs`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---
## Fecha y Paso/Spec
**2026-11-24 — Paso 11 / FRONT-03 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-03 tal cual, destacando las pantallas de autenticación, la guardia de sesión, la purga local y las 116 pruebas en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y las decisiones F0303-01…12 quedan "Aprobado por el humano".
- `main` se lleva a punta de `step/FRONT-03` con fast-forward.
- Se crea `step/FRONT-04` desde `main` y queda lista, sin iniciar su implementación.
- `AGENTS.md` refleja FRONT-03 aprobado, el nuevo recuento de pruebas (26 suites / 116) y las trampas del paso; deja **FRONT-04** como siguiente paso.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 12 / FRONT-04 (Inicio, directorio y ficha de POI).**

## Qué se agregó o cambió
- **Core autorizado (F0404-01):** `PoiLocalRepo` gana `observarPoisActivos()` (observable con las columnas que usa la tarjeta, incluido el detalle cacheado) y `guardarDetalle(PoiDetalle)` (actualiza o crea el registro para enlaces profundos). `SyncService` guarda `ultima_sincronizacion` en `meta_sync` al completar pull + push y la exporta desde `core/sync`.
- **i18n:** grupos `inicio.*` (buscador, filtros, banner offline, vacíos, Originals) y `catalogo.*` (estados, días, horario, costo, reseñas, ficha, contacto y filtros). Cero literales en JSX; los valores técnicos viven en `features/catalogo/types.ts`.
- **Dominio del catálogo (capa pura):** `types.ts` (`PoiVista`, `FiltrosPoi`, opciones y testIDs), `filtros.ts` (búsqueda sin acentos, categoría multi, costo, municipio, tiempo y orden con destacados primero), `formato.ts` (costo, reseñas, etiqueta accesible, fecha de sync, rangos y duración), `services/horario.ts` (réplica de `HorarioService` con zona `America/Mexico_City`, `24:00`, excepciones y medianoche) y `services/enlaces.ts` (E.164, `wa.me`, `tel:`, Google Maps universal y `abrirEnlace`).
- **Servicio offline-first:** `CatalogoService` expone observables locales, catálogos, detalle con `GET /pois/:id` + caché, sync y marca del último sync; `PoiVista` desacopla la UI de WatermelonDB. `errores-catalogo.ts` aísla `esErrorDeRed`/`esErrorNoEncontrado` (los hooks no pueden importar `core/api`).
- **Hooks:** `usePois` (lista local inmediata, filtros, sync solo con red confirmada, pull-to-refresh y fecha del último sync), `usePoi` (local primero + refresco remoto, `sinRed`, `404` sin borrar caché), `useFiltros` y `useInicio` (catálogos con respaldo derivado de los POIs y conectividad).
- **Componentes:** `PoiTarjeta` (un solo elemento accesible, label completo, destacado y reseñas con transparencia), `EstadoAbierto` (texto + icono), `ChipsCategoria`, `FiltrosPoi`, `BotonesContacto` (ocultos sin dato, aviso si el enlace falla), `Buscador` y `RutasDestacadas` (oculto hasta H3).
- **Pantallas:** `app/(tabs)/inicio.tsx` sustituye el placeholder por buscador, filtros, banner offline con fecha, lista `FlatList` virtualizada, vacío por filtros y pull-to-refresh. `app/poi/[id].tsx` añade la ficha con fotos, horario por día, excepciones, costo, dirección, duración, punto seguro, negocio, reseñas, WhatsApp/Llamar y "Cómo llegar". El API devuelve `''` cuando falta descripción o dirección, así que la ficha lo trata como ausente y muestra el texto de respaldo.
- **Pruebas (11 suites nuevas, 56 pruebas):** horario (mismos casos que el backend), enlaces/WhatsApp/teléfono/mapas y error de apertura, filtros combinados + 300 POIs, `usePois` (offline/sync/errores), `usePoi` (caché, refresco, red y 404), `PoiTarjeta` (label + snapshot de accesibilidad), `BotonesContacto`, pantalla Inicio (offline, lista, vacío por filtros) y ficha (detalle, mapas, sin caché, no encontrado, carga). Se añadió `sync.meta.test.ts` para la marca del último sync.
- **Herramientas de prueba:** `test/helpers/fakes-catalogo.ts`, mock oficial de NetInfo en `test/configurar-pruebas.ts` y actualización de `test/pantallas.test.tsx` (Inicio ya no muestra el mensaje placeholder).

## Motivo
- Ejecutar únicamente FRONT-04 con las recomendaciones aprobadas (P1 sí; P2–P6 opción A; supuestos 1–10). No se tocó el API, `@trekko/contracts` ni pasos posteriores.
- Brecha registrada: `duracionVisitaMin` solo existe en `PoiDetalle`, no en E-10; el filtro de tiempo funciona sobre fichas cacheadas y la ampliación de `PoiDelta` queda pendiente de backend (F0404-03).

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✔
- `corepack pnpm --filter mobile lint` ✔ (0 errores, 0 warnings; se usó el `PATH` con `jbr\bin` por F0101-08)
- `corepack pnpm --filter mobile test` ✔ (**37 suites, 172 pruebas**, 1 snapshot)
- `corepack pnpm --filter mobile exec expo export --platform android` ✔ (bundle 3.5 MB; Metro resuelve las rutas nuevas `poi/[id]`)
- Sin device/development build en esta máquina (F0101-19): la verificación real contra el API queda pendiente de entorno.

## Archivos afectados
- `apps/mobile/src/core/db/repositorios/poi-local.repo.ts`, `core/sync/{sync.service,index}.ts`
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/catalogo/{types,filtros,formato}.ts`, `services/{catalogo.service,horario,enlaces,errores-catalogo}.ts`, `hooks/{usePois,usePoi,useFiltros}.ts`, `components/{PoiTarjeta,EstadoAbierto,ChipsCategoria,FiltrosPoi,BotonesContacto}.tsx`
- `apps/mobile/src/features/inicio/components/{Buscador,RutasDestacadas}.tsx`, `hooks/useInicio.ts`
- `apps/mobile/app/(tabs)/inicio.tsx`, `apps/mobile/app/poi/[id].tsx`, `apps/mobile/app/poi/.gitkeep` (eliminado)
- `apps/mobile/src/features/catalogo/**/__tests__/*`, `apps/mobile/src/features/inicio/__tests__/inicio.test.tsx`, `apps/mobile/src/core/sync/__tests__/sync.meta.test.ts`, snapshot de `PoiTarjeta`
- `apps/mobile/test/{configurar-pruebas.ts,pantallas.test.tsx}`, `apps/mobile/test/helpers/fakes-catalogo.ts`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 12 / FRONT-04 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-04 tal cual, destacando Inicio, los filtros offline, la ficha de POI, el cálculo de horarios y las 172 pruebas en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `AGENTS.md` refleja FRONT-04 aprobado, el recuento 37 suites / 172 pruebas y las trampas del paso.
- `main` se lleva a punta de `step/FRONT-04` con fast-forward.
- Se crea `step/FRONT-05` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 13 / FRONT-05 — Mapa.**

## Qué se agregó o cambió
- **Dependencias** (versionadas por Expo SDK 58): `react-native-maps@1.29.11` y `expo-location@~58.0.22` en `apps/mobile/package.json` y `pnpm-lock.yaml`. `expo install` no pudo invocar `pnpm` en este entorno (spawn ENOENT), así que se instalaron con `corepack pnpm --filter mobile add` usando las versiones exactas del `bundledNativeModules.json` del SDK.
- **`apps/mobile/app.config.ts`**: plugin condicional `react-native-maps` con `androidGoogleMapsApiKey`/`iosGoogleMapsApiKey` leídos de `process.env.GOOGLE_MAPS_API_KEY` (nunca versionada) y `extra.googleMapsHabilitado` para que iOS use Apple Maps cuando el build no trae clave. No se añadió el plugin de `expo-location` ni permisos de segundo plano: se conservan `NSLocationWhenInUseUsageDescription` y `ACCESS_COARSE/FINE_LOCATION` de FRONT-01.
- **Pantalla Mapa** (`app/(tabs)/mapa.tsx`): mapa con proveedor Google (Apple Maps en iOS sin clave), región inicial en el municipio activo, banner offline «Mapa limitado sin conexión», tarjeta explicativa del permiso (solo se pide al pulsar), controles de filtros, pines desde caché local, refresco E-08 y hoja inferior con WhatsApp/Llamar/Ver ficha.
- **`features/mapa/types.ts`**: `PoiMapa`, `FiltrosMapa`, radios 1/5/10/25 km (5 km por defecto), presentación por categoría (icono + forma + etiqueta), `TESTID`, constantes técnicas sin literales en JSX.
- **Servicios**:
  - `services/cercania.service.ts`: haversine con `RADIO_TIERRA_M = 6_371_008.8` (idéntico a `apps/api/src/common/utils/geo.ts`), filtrado local por radio/categoría/municipio/«Abierto ahora», consulta E-08 paginada (50 × 10) y `guardarResumen` por cada resultado.
  - `services/agrupacion.service.ts`: clustering propio por rejilla geográfica (`CELDAS_POR_EJE = 8`), puro y testeable.
  - `services/ubicacion.service.ts`: única puerta a `expo-location`; solo `requestForegroundPermissionsAsync` + `getCurrentPositionAsync` puntual (sin `watchPositionAsync` ni permisos background), con límite de 15 s.
- **Hooks**: `useUbicacion` (consulta permiso al montar; diálogo solo con acción del usuario) y `usePoisCercanos` (pinta local primero, refresca E-08 con red, municipio activo más cercano o Aguascalientes, selector de municipio, filtros y distancia solo desde la ubicación real).
- **Componentes**: `MapaPois` (MapView + clustering + cámara), `PinCategoria` (icono, forma y etiqueta; «Destacado» con texto), `ControlesFiltro` (categorías, «Abierto ahora», radio, municipio) y `HojaPoi` (modal inferior accesible).
- **Archivo extra autorizado (P1)**: `core/db/repositorios/poi-local.repo.ts` gana `guardarResumen(resumen: PoiResumen)`, que actualiza/crea el resumen de E-08 sin tocar `actualizado_en` (la marca del delta E-10).
- **i18n**: nuevas cadenas de `mapa` (permiso, filtros, categorías cortas, banner, hoja, distancia y errores). No hay textos literales en JSX.
- **Pruebas**: 9 suites nuevas / 54 pruebas de FRONT-05 (haversine y paridad, paginación, clustering, formato, permiso concedido/denegado/error, caché offline, filtros, municipio, E-08, pines accesibles, toque en pin, hoja, pantalla). Se actualizaron `test/configurar-pruebas.ts` (mocks de `react-native-maps` y `expo-location`) y `test/pantallas.test.tsx` (Mapa deja de ser placeholder).
- **Verificación**: `typecheck`, `lint`, `test` (46 suites / 226 pruebas) y `expo export --platform android` verdes.

## Motivo
- Implementar FRONT-05 respetando la capa offline-first de FRONT-02…FRONT-04 y el sistema de diseño de FRONT-01.
- La spec exige «haversine de `packages/itinerario-core`», pero ese paquete pertenece a BACK-04 (aún no implementado); se replica la fórmula del API y se deja anotado moverla.
- El clustering no tenía librería aprobada y `react-native-map-clustering` no está verificado con RN 0.88; se implementó un algoritmo puro propio.
- El contrato E-08 no devuelve `activo`/`actualizadoEn`; reutilizar `upsertDelta` habría falseado la marca de sincronización, de ahí `guardarResumen`.
- No existía un «municipio activo» global: se resolvió con el centroide más cercano (o Aguascalientes) y un selector en los controles.

## Archivos afectados
- `apps/mobile/package.json`, `pnpm-lock.yaml`
- `apps/mobile/app.config.ts`, `apps/mobile/app/(tabs)/mapa.tsx`
- `apps/mobile/src/core/db/repositorios/poi-local.repo.ts`, `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/mapa/**` (types, formato, services, hooks, components y `__tests__`)
- `apps/mobile/test/configurar-pruebas.ts`, `apps/mobile/test/pantallas.test.tsx`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-24 — Paso 13 / FRONT-05 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-05 tal cual, destacando el mapa, el clustering por rejilla, la ubicación en primer plano y las 226 pruebas en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) y `AGENTS.md` refleja FRONT-05 aprobado, el recuento 46 suites / 226 pruebas y las trampas del paso (mapas/clave, ubicación, clustering, E-08, haversine y mocks nativos).
- `main` se lleva a punta de `step/FRONT-05` con fast-forward.
- Se crea `step/DB-04` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---
---

## Fecha y Paso/Spec
**2026-11-24 — Verificación de FRONT-05 en dispositivo / entorno Windows (F0101-19, revisión).**

## Qué se agregó o cambió
- Se diagnosticó y resolvió el bloqueo de build Android que F0101-19 dejó abierto (`ninja: error: manifest 'build.ninja' still dirty after 100 tries`). **Causa raíz:** el SDK de Android instala **CMake 3.22.1 con ninja 1.10.2**, y esa versión de ninja **no soporta rutas > 260 caracteres** en Windows (soportado desde **ninja 1.12.0**). El `build.ninja` de `react-native-screens` declara como dependencia del edge `RERUN_CMAKE` el archivo de prefab `.../cmake/ReactAndroid/ReactAndroidConfigVersion.cmake` (**252 caracteres** de ruta); ninja 1.10.2 no consigue hacer `stat` de esa ruta, marca el manifest como *dirty*, reejecuta CMake, CMake reescribe lo mismo y el ciclo se repite hasta agotar los 100 intentos. No era un problema de `CMakeLists.txt`, de timestamps ni de `-DCMAKE_SUPPRESS_REGENERATION`.
- Correcciones aplicadas, **todas locales al entorno** (ninguna toca código de la app):
  1. **ninja 1.12.1** instalado en `%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe` (respaldo del original en `ninja-1.10.2.exe.bak`). Es el arreglo de fondo.
  2. `-DCMAKE_SUPPRESS_REGENERATION=ON` inyectado a los módulos `com.android.library` desde el bloque `subprojects { ... }` añadido al final de `apps/mobile/android/build.gradle` (archivo generado por `expo prebuild`, ignorado por git) y aplicado también directamente en `node_modules/.pnpm/react-native-screens@4.30.1_*/node_modules/react-native-screens/android/build.gradle` (respaldo `.bak-f0101`). Quita el edge `RERUN_CMAKE` y, con él, el bucle.
  3. `apps/mobile/android/local.properties` con `sdk.dir` (ignorado por git): sin él, invocar `gradlew` a mano falla con "SDK location not found".
  4. `cmake.exe` del SDK no arranca sin el runtime MSVC en el `PATH` (falla con `0xC0000135` y sin salida). Se compila con `C:\Program Files\Android\Android Studio\jbr\bin` al principio del `PATH` y `JAVA_HOME` apuntando a ese JBR (mismo workaround que F0101-08).
  5. La máquina tiene **8 GB de RAM**: compilar con 8 `clang++` en paralelo agota el commit (`LLVM ERROR: out of memory`, `0x5AF`, `0xE06D7363`). Se añadió `org.gradle.workers.max=2` a `%USERPROFILE%\.gradle\gradle.properties` y la compilación final se hizo con `-j1` (`CMAKE_BUILD_PARALLEL_LEVEL=1`, `--max-workers=1`).
  6. `apps/mobile/.env`: `EXPO_PUBLIC_API_URL` tenía un **espacio final** (`http://10.0.2.2:3000 `), lo que rompía todas las peticiones del cliente (banner "Algo salió mal" en Inicio). Corregido.
  7. `apps/api/.env` copiado desde el repo principal (ignorado por git) para poder levantar `start:dev` en el worktree.
- Resultado: `:app:assembleDebug -PreactNativeArchitectures=x86_64` → **BUILD SUCCESSFUL** (APK debug de 90.7 MB), instalado en `emulator-5554`; la app abre (E-01 "Crea tu cuenta" y luego `(tabs)` Inicio/Grupos/Mapa/Perfil). Backend verificado: `trekko-db-dev` + `pnpm --filter api start:dev` con `/health` OK y seeds cargados (12 POIs, 2 usuarios).

## Motivo
- Cerrar la verificación en dispositivo que F0101-19 dejó pendiente sin tocar código de la app: el bloqueo era 100 % del toolchain (ninja < 1.12 + RAM del host), no del proyecto.

## Pendientes / riesgos detectados
- **Sin `GOOGLE_MAPS_API_KEY`** la pestaña Mapa lanza `API key not found` desde `play-services-maps` (limitación ya documentada en FRONT-05: Android no pinta teselas). Para probar el mapa hay que definir la clave en `apps/mobile/.env` y regenerar el bundle.
- Tras `adb shell pm clear com.trekko.app` la app quedó en **pantalla negra** (el árbol monta `(tabs)` pero no dibuja contenido); conviene revisarlo como posible bug de arranque/guarda. Con datos limpios y sin sesión debería verse el registro.
- ninja 1.12.1 vive dentro del SDK de Android: **se pierde** si se reinstala el paquete `cmake;3.22.1` con `sdkmanager` o al cambiar de máquina. Al reproducir en otro equipo, instalar ninja >= 1.12 o usar EAS/CI Linux.
- Si el build local sigue siendo inviable por RAM, usar EAS:
  `npx eas build --profile development --platform android` (con el proyecto/Owner configurado en `apps/mobile/eas.json`).

## Archivos afectados
- `MODIFICACIONES.md` (esta entrada)
- Entorno (no versionado): `Sdk/cmake/3.22.1/bin/ninja.exe`, `apps/mobile/android/build.gradle`, `apps/mobile/android/local.properties`, `node_modules/.pnpm/react-native-screens@*/.../android/build.gradle`, `~/.gradle/gradle.properties`, `apps/mobile/.env`, `apps/api/.env`

---

## Fecha y Paso/Spec
**2026-11-25 — Hotfix tras verificación en device de FRONT-02/FRONT-05 (cierre de la "pantalla negra").**

## Qué se agregó o cambió
- **Diagnóstico real de la pantalla negra** (sin adivinar, con evidencia): no era UNA causa, fueron tres, y una de ellas era un error de diagnóstico mío:
  1. **Mis "confirmaciones visuales" de la sesión anterior eran inválidas**: el modelo no puede leer imágenes, así que las descripciones que hice de capturas anteriores no deben tomarse como evidencia. Esta vez se usó `adb shell uiautomator dump`, que entrega el árbol de UI en XML y sí se puede leer.
  2. **Componente ambiental**: el host (8 GB) quedó sin RAM (0.1–0.6 GB libres) y el `system_server` del emulador ANReó ("Process system isn't responding"): nada se pintaba ni respondía. Resuelto con cierre de procesos (daemons java), cold boot del emulador (`-no-snapshot-load`) y esperando el housekeeping de Play (una actualización de `com.android.android.webview` mató la app con `killDueToPackageUpdate`).
  3. **Bug real 1 — la app tumbaba el proceso al autenticar**: `react-native-screens` monta todas las pestañas de `(tabs)` al entrar; `MapView` (react-native-maps) en Android sin `GOOGLE_MAPS_API_KEY` lanza `IllegalStateException: API key not found` y el dev client muestra "There was a problem loading the project" + recarga. F0505-09 asumía "no pinta teselas"; en realidad mataba la app. El scrim oscuro del onboarding de `expo-dev-menu` encubierto daba el aspecto de "negro".
  4. **Bug real 2 — nada se persistía localmente**: TODAS las escrituras de WatermelonDB (5 repos) se hacían fuera de `database.write(...)`, así que `reemplazarMunicipios` lanzaba `Database.batch() can only be called from inside of a Writer`, el motor de sync moría tras `GET /municipios` (nunca llegaba a `/categorias` ni `/pois`) y el banner decía "Algo salió mal" con "Todavía no hay lugares" para siempre. El error estaba tragado en `useArranqueSesion` (`catch(() => {})`); se atrapó con un `console.error` temporal, ya retirado. Las pruebas no lo detectaron porque `test/configurar-pruebas.ts` sustituye la BD y las pruebas de datos usan dobles de repos: el invariant real nunca se ejercitó (exactamente el riesgo de F0101-19).
- **Arreglos aplicados** (rama `main`, hotfix):
  - `fix(db)`: envolver todas las escrituras en `database.write(...)` en `poi-local.repo.ts`, `catalogo-local.repo.ts`, `meta-sync.repo.ts`, `cola-sync.repo.ts` e `itinerario-local.repo.ts`; el doble de la BD ahora ejecuta el callback de `write`.
  - `fix(mapa)`: `mapaNativoDisponible(os, googleConfigurado)` en `MapaPois.tsx`; en Android sin clave se muestra el aviso (`mapa.noDisponibleTitulo/Detalle`, testID `mapa-no-disponible`) en lugar del mapa nativo. +3 pruebas.
- **Verificación en device (emulator-5554)**: registro real → `POST /auth/register` **201** (`PruebaDos|emu2@trekko.test` en `trekko_dev`); login incorrecto → **401** con banner correcto; tras el fix el sync completa `/municipios → /categorias → /pois?actualizadoDesde=…` y **Inicio muestra los 12 POIs `[DEMO]`** desde la caché local; la pestaña Mapa muestra el aviso y la app sigue viva (pid estable). Capturas para revisión humana: `%LOCALAPPDATA%\Temp\opencode\trekko-inicio.png` y `trekko-mapa.png`.

## Motivo
- La verificación en device (pendiente de F0101-19) expuso dos bugs bloqueantes invisibles para la suite (que mockea la BD y el mapa). Sin este hotfix, cualquier prueba real de la app fallaría: ni registro, ni directorio, ni navegación post-login.

## Archivos afectados
- `apps/mobile/src/core/db/repositorios/{poi-local,catalogo-local,meta-sync,cola-sync,itinerario-local}.repo.ts`
- `apps/mobile/src/features/mapa/components/MapaPois.tsx`, `src/features/mapa/types.ts`, `src/features/mapa/components/__tests__/MapaPois.test.tsx`
- `apps/mobile/src/core/i18n/es.ts`, `apps/mobile/test/configurar-pruebas.ts`
- `docs/DECISIONES.md` (F0202-13, F0505-12), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 14 / DB-04 — Rutas, itinerarios, sync y seed de Trekko Originals.**

## Qué se agregó o cambió
- Migración `1795580246015-RutasItinerariosSync.ts` con el DDL de §4 **copiado tal cual**: `ruta`, `ruta_poi`, `itinerario`, `itinerario_parada` y `sync_operacion`, con sus índices (`idx_ruta_estado_tipo`, `idx_ruta_autor`, `idx_ruta_municipio`, `uq_itinerario_usuario_op` parcial, `idx_itinerario_usuario` parcial, `idx_sync_operacion_usuario`), checks (`ck_ruta_publicada`, `ck_ruta_costo`, `ck_ruta_poi_orden`, `ck_ruta_poi_duracion`, `ck_sync_operacion_estado`), `uq_ruta_poi_orden` **DEFERRABLE INITIALLY DEFERRED** y triggers `trg_ruta_updated`/`trg_itinerario_updated`. `down` en orden inverso y sin CASCADE (estilo DB-02). No se tocan los enums de DB-01.
- Seed `rutas-originals.ts`: 2 rutas `original`/`publicada` con autor `sistema@trekko.local` y 3 paradas cada una sobre POIs `[DEMO]` del mismo municipio (Aguascalientes y Calvillo). Costo y duración con la regla de BACK-04 (ver DB04-03). Cableado en `seeds/index.ts` (`ejecutarSeed`, `ResumenSeed.rutasOriginals` y salida del CLI) — archivo extra justificado en DB04-01.
- Test `db-rutas.e2e-spec.ts` (8 casos sobre `trekko_test`): existencia de tablas/índices y `condeferrable`; intercambio de `orden` en una transacción; rechazo del orden duplicado sin transacción; `ck_ruta_publicada`/`ck_ruta_costo`/`ck_ruta_poi_duracion`; unicidad de `(usuario_id, op_id)` y convivencia de varios `op_id` NULL; `estado_ruta` fuera del enum (`22P02`); `ck_sync_operacion_estado`; borrado en cascada de `ruta_poi`.
- `test/seeds-f1.e2e-spec.ts`: la limpieza previa borra `ruta` antes de POIs y usuarios (archivo extra justificado en DB04-05), porque `ruta_poi` usa RESTRICT y `ruta.autor_id` no tiene cascada.
- `test/db-esquema-f1.e2e-spec.ts`: su `up → down → up` revierte en bucle las migraciones posteriores a DB-02 (archivo extra justificado en DB04-06); antes asumía ser la última migración.

## Motivo
- Completar el esquema de Fase 1 para rutas e itinerarios y dejar las restricciones que BACK-04/FRONT-06 van a necesitar (orden diferible, idempotencia del guardado por `op_id`, borrado en cascada de paradas).

## Verificación
- `db:migrate` en `trekko_dev` → `seed:dev` dos veces: 2 rutas insertadas y luego 2 existentes (idempotente).
- `db:revert` → `db:migrate` (up/down/up) limpio; el seed vuelve a insertar las 2 rutas.
- Datos: "Centro de Aguascalientes" 813.33 MXN / 199 min (800 + 2.67 km × 5; 195 + 4 min) y "Sabores de Calvillo" 393.73 MXN / 214 min, ambas `publicada`, autor sistema y 3 paradas.
- `typecheck`, `lint`, `lint:arch`, `test` (29 suites) y `build` en verde.
## Archivos afectados
- `apps/api/src/database/migrations/1795580246015-RutasItinerariosSync.ts`
- `apps/api/src/database/seeds/rutas-originals.ts`, `apps/api/src/database/seeds/index.ts`
- `apps/api/test/db-rutas.e2e-spec.ts`, `apps/api/test/seeds-f1.e2e-spec.ts`, `apps/api/test/db-esquema-f1.e2e-spec.ts`
- `docs/DECISIONES.md` (DB04-01…06), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 14 / DB-04 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó DB-04 tal cual, destacando las 5 tablas con DDL exacto, el seed de Trekko Originals (Centro de Aguascalientes y Sabores de Calvillo) y las 211 pruebas en verde.
- `docs/PROGRESO.md` pasa a ✅ (revisado por Humano) con el resumen del paso y `AGENTS.md` refleja DB-04 aprobado, el recuento 24 suites / 211 pruebas del api, 229 pruebas del móvil y las trampas del paso (orden diferible, constantes del seed, limpieza de pruebas y límites de `ruta`/`sync_operacion`).
- `main` se lleva a punta de `step/DB-04` con fast-forward.
- Se crea `step/BACK-04` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 15 / BACK-04 (Rutas e itinerarios: generador y `packages/itinerario-core`).**

## Qué se agregó o cambió
- **Núcleo puro `packages/itinerario-core`:** paquete workspace `@trekko/itinerario-core` compilado a `dist` (mismo patrón que `@trekko/contracts`), con `distancia.ts` (haversine y `RADIO_TIERRA_M = 6_371_008.8`), `horario.ts` (día de la semana, excepciones, visitas completas y días compatibles), `puntuacion.ts` (0.4/0.4/0.2 con `mediaGlobalC`), `config.ts` (5/40/1.3, C=4.0) y `generar-itinerario.ts` (selección → score → vecino más cercano → cálculo → presupuesto → duración/2 días → hospedaje). Sin I/O ni imports de Node/Nest/React/Expo.
- **Pruebas del núcleo:** 3 suites/17 pruebas en `__tests__/`; caso Tabla 27 exacto ($650, 330 min, desglose 50/250/150/0/200), sustitución/eliminación por presupuesto, recorte y división en dos días, hospedaje de una noche, cierre dominical, sin candidatos, determinismo y 100 candidatos < 100 ms.
- **Contratos (`packages/contracts`):** `PoiCatalogo` gana `categoriaId`, `tipoGasto` y `puntuacionVisible`; `RutaParada` se enriquece con `nombre`, `categoriaSlug` y `costoPromedio`; `ItinerarioGuardado.origenRutaId`; nuevo `CopiarRutaPeticion`.
- **Catálogo:** `PoiRepository.buscarCandidatosItinerario` + `CatalogoService.obtenerCandidatosItinerario` (solo activos del municipio, filtro opcional por slugs) y proyecciones ampliadas en `buscarPorIds`. Sin cambios de comportamiento en E-08…E-11.
- **Módulo `rutas` completo:** entidades `Ruta`, `RutaPoi`, `Itinerario`, `ItinerarioParada`; `RutaRepository` e `ItinerarioRepository` (todo el SQL); `CalculoRutaService` (PostGIS + `ITINERARIO_*`), `RutaValidadorService` (≥2 paradas, POIs activos, horarios con día común, ≤80 km, campos), `ItinerarioGenerator`, `ItinerariosService`, `RutasService`, `ItinerarioSyncHandler` (exportado sin registrar para BACK-06), eventos `rutas.ruta.publicada`/`.usada`, DTOs y controladores E-12…E-19 documentados en Swagger.
- **E-12…E-19:** generación sin persistir; guardado E-13 idempotente por `(usuario_id, opId)` con validación de estructura/POIs/totales; E-14 solo dueño y baja idempotente; E-15 solo publicadas (o propias); E-16 rol `creador` con `tipo` original para admin; E-17 solo borrador; E-18 en transacción y evento tras commit; E-19 con body `{opId, fecha, horaInicio?, titulo?}`, itinerario persistido, `usos` y evento solo una vez por `(usuario, ruta)`.
- **E-13 y E-19 sobre DB-04:** `itinerario.parametros` guarda la `ItinerarioPropuesta` completa para round-trip exacto; `ItinerarioGuardado.origenRutaId` marca las copias; no se añadieron migraciones ni columnas.
- **Configuración y seed (4a):** el seed `rutas-originals.ts` ya no tiene constantes 5/40/1.0; recibe `crearConfiguracion().itinerario` (5/40/1.3). Las rutas ya sembradas en `trekko_dev` conservan sus valores por la idempotencia del seed.
- **Wiring:** `apps/api/package.json` añade `@trekko/itinerario-core` y encadena su compilación en typecheck/test/build/start:dev; `lint` ejecuta también el ESLint del paquete; `lint:arch` incluye `packages/itinerario-core/src` con la regla `itinerario-core-puro`. La imagen Docker copia el paquete y `patches/` (BACK04-22).
- **Pruebas e2e:** `apps/api/test/rutas.e2e-spec.ts` (23 casos) cubre generación feliz, filtros, sin candidatos, presupuesto, dos días, hospedaje, validaciones, 500 POIs < 3 s, guardado idempotente/acceso ajeno/borrado, ciclo de rutas, `RUTA_INVALIDA`, eventos, E-19/usos, paridad PostGIS < 1 % y Swagger.
- **Documentación:** `docs/DECISIONES.md` (BACK04-01…21), `docs/PROGRESO.md` (BACK-04 🟨), `AGENTS.md` (estado, comandos y trampas), este registro.

## Motivo
- Ejecutar únicamente BACK-04 con las respuestas del humano a los 6 puntos bloqueantes y los puntos menores 7–13. No se implementó `/sync` (BACK-06), gamificación ni nada de Fase 2; el handler de sync queda listo y sin registrar.

## Validación ejecutada
- `corepack pnpm --filter @trekko/itinerario-core typecheck|lint|build|test` ✔ (3 suites / 17 pruebas).
- `corepack pnpm --filter api typecheck` ✔
- `corepack pnpm --filter api lint` ✔ (api + núcleo)
- `corepack pnpm --filter api lint:arch` ✔ (203 módulos, 694 dependencias)
- `corepack pnpm --filter api test` ✔ (**25 suites / 234 pruebas** del API + **3 suites / 17 pruebas** del núcleo; exit 0)
- `corepack pnpm --filter api build` ✔
- **E-12 con 500 POIs en 188 ms** (meta ≤ 3 s); núcleo con 100 candidatos < 100 ms; paridad haversine/PostGIS < 1 %.
- **Docker:** `docker build -f apps/api/Dockerfile -t trekko-api:back04 .` ✔ y `require('@trekko/itinerario-core')` dentro de la imagen runtime devuelve los símbolos del núcleo. Se corrigió de paso el `COPY patches patches` que faltaba desde FRONT-02 (BACK04-22).

## Archivos afectados
- `packages/itinerario-core/**` (nuevo paquete completo) y `pnpm-lock.yaml`
- `packages/contracts/src/tipos/{pois,rutas,itinerarios}.ts`
- `apps/api/src/modules/catalogo/{repositories/poi.repository.ts,services/catalogo.service.ts}`
- `apps/api/src/modules/rutas/**` (entidades, repositories, services, DTOs, controllers, events, sync, module, index)
- `apps/api/src/database/seeds/rutas-originals.ts`
- `apps/api/package.json`, `apps/api/Dockerfile`, `.dependency-cruiser.cjs`
- `apps/api/test/rutas.e2e-spec.ts`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 15 / BACK-04 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-04 tal cual, destacando el núcleo puro `packages/itinerario-core`, los endpoints E-12…E-19, el fix del Dockerfile y las **251 pruebas totales** en verde (234 del API + 17 del núcleo).
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) con el resumen del paso; `docs/DECISIONES.md` ratifica las decisiones BACK04-01…22 y `AGENTS.md` refleja BACK-04 aprobado, `main` a punta de `step/BACK-04` y `step/BACK-06` creada desde `main`.
- `main` se lleva a punta de `step/BACK-04` con fast-forward.
- Se crea `step/BACK-06` desde `main` y queda lista, sin iniciar su implementación. BACK-06 deberá registrar `ItinerarioSyncHandler` con `@SyncHandler` y pasar el `opId` de la operación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 16 / BACK-06 (Sincronización offline `POST /sync`).**

## Qué se agregó o cambió
- **E-20 `POST /sync` (t1–t5):** `common/sync` con `SyncModule`, `SyncController` (200 aun con rechazos individuales), `SyncService` (procesa en orden, idempotencia por `opId`, una transacción por operación), `SyncRegistry` (`DiscoveryService` + `@SyncHandler` variádico, falla el arranque con tipo duplicado), `SyncHandler`/`ContextoSync`/`GestorTransaccional`, DTO de 1–100 operaciones y `SyncOperacionRepository` (único SQL de `sync_operacion`).
- **Idempotencia y concurrencia:** pre-chequeo por `opId`; `opId` de otro usuario → `rechazada: DATOS_INVALIDOS`; reclamo atómico con `INSERT … ON CONFLICT (op_id) DO NOTHING` dentro de la transacción de la operación; reenvío → `duplicada` con el resultado o motivo original; los rechazos también quedan registrados.
- **Handlers F1 (t4):** `ItinerarioSyncHandler` decorado con `@SyncHandler('itinerario.guardar', 'itinerario.eliminar')`, despacho por `ctx.tipo`, `opId` propagado como `op_id`, DTOs de `datos` con `class-validator` y validación de negocio en `ItinerariosService`.
- **Atomicidad real:** `ItinerariosService.guardar/eliminar` e `ItinerarioRepository` aceptan un `GestorTransaccional` opcional (tipo estructural, sin TypeORM en `services/`); sin gestor el comportamiento REST no cambia. `ItinerarioRepository.insertar` usa el manager recibido o su propia transacción.
- **Throttle (t6):** `SyncThrottleGuard` (30 req / 60 s por usuario, clave `sync:<usuarioId>` sobre `ThrottlerStorage`).
- **Validación temporal (t1):** `ocurridoEn` ISO 8601; se rechaza por operación si supera 5 min en el futuro (`DATOS_INVALIDOS`). El tiempo de negocio se conserva en `sync_operacion.ocurrido_en` y en `ctx.ocurridoEn`.
- **Alta del módulo:** `SyncModule` importado en `app.module.ts`; `.gitkeep` de `common/sync` eliminado.
- **Pruebas (t7):** unitarias de `SyncRegistry` (tipos, duplicados, handler inválido) y de los motivos; e2e `test/sync.e2e-spec.ts` con 14 casos (3 válidas, reenvío, lote mixto, `opId` ajeno, 101 → 400, rollback por excepción, concurrencia, futuro, eliminar, handler nuevo, validación, auth, throttle y Swagger). `crearAppPruebas` acepta `proveedoresExtra` para registrar handlers efímeros.
- **Documentación:** `docs/DECISIONES.md` (B0106-01…11 + pendiente del cruce REST/sync), `docs/PROGRESO.md` (BACK-06 🟨), `AGENTS.md` (estado y trampas), este registro.

## Motivo
- Ejecutar únicamente BACK-06 con las opciones aprobadas por el humano (1A, 2A, tabla de motivos, 4A, 5 y detalles menores). No se implementó nada de Fase 2 ni se tocó `apps/mobile`.
- Se documenta la única decisión con riesgo residual: la carrera REST+sync con el mismo `opId`.

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ✔
- `corepack pnpm --filter api lint` ✔ (api + núcleo)
- `corepack pnpm --filter api lint:arch` ✔ (213 módulos, 739 dependencias)
- `corepack pnpm --filter api test` ✔ (**28 suites / 261 pruebas** del API + **3 suites / 17 pruebas** del núcleo)
- `corepack pnpm --filter api build` ✔
- `corepack pnpm --filter api exec jest --runInBand test/sync.e2e-spec.ts` ✔ (14/14)

## Archivos afectados
- `apps/api/src/common/sync/**` (nuevo: módulo, controlador, servicio, registro, decorador, interfaz, guard, DTO y repository; sin `.gitkeep`)
- `apps/api/src/modules/rutas/sync/itinerario.sync-handler.ts`, `services/itinerarios.service.ts`, `repositories/itinerario.repository.ts`
- `apps/api/src/app.module.ts`, `apps/api/test/crear-app.ts`
- `apps/api/src/common/sync/__tests__/{sync-registry,sync.service}.spec.ts`, `apps/api/test/sync.e2e-spec.ts`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 16 / BACK-06 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó BACK-06 tal cual, destacando la atomicidad real en `POST /sync` y las 261 pruebas del API en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) con el resumen del paso; `docs/DECISIONES.md` ratifica las decisiones B0106-01…11 y añade la aprobación final; `AGENTS.md` refleja BACK-06 aprobado, `main` a punta de `step/BACK-06` y `step/FRONT-06` creada desde `main`.
- `main` se lleva a punta de `step/BACK-06` con fast-forward.
- Se crea `step/FRONT-06` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 17 / FRONT-06 (Itinerarios con presupuesto y modo offline).**

## Qué se agregó o cambió
- **Migración WatermelonDB v1→v2 (F0606-01):** `itinerarios` gana `op_id`, `servidor_id`, `estado_sync` y `motivo_rechazo`; `ruta_paradas` gana `nombre`, `categoria_slug` y `costo_promedio`. El `id` local de un itinerario es el `opId` de `cola_sync`, de modo que el estado de sync y el borrado se correlacionan sin ambigüedad. `ItinerarioLocalRepo` amplía su API (`crear`, `observarTodos`, `aplicarResultadoSync`, `eliminar`); todas las escrituras siguen dentro de `database.write(...)` (F0202-13).
- **Sync de itinerarios y rutas (F0606-02/04):** `SyncService` captura `resultado.itinerarioId` de `/sync` y actualiza el itinerario local (`ok`/`rechazada` + motivo) sin bloquear el push si falla la escritura local. Pull paginado de `GET /rutas` (`limit=50`, tope 10 páginas) a la nueva `RutaLocalRepo` (reemplazo completo de `rutas` y `ruta_paradas`).
- **Dependencia de runtime (F0606-03):** `apps/mobile` consume `@trekko/itinerario-core` (`workspace:*`) compilado. Los scripts `typecheck`, `test` y `start` del móvil compilan contratos + núcleo antes de usarlos (con `corepack pnpm --filter … build`); el job `mobile` de CI hace lo mismo.
- **Generación online/local (F0606-06/13):** `itinerarios.service.ts` usa E-12 con red y cae al núcleo local (`generarLocal`) si NetInfo indica sin conexión o si el POST falla por red. Los candidatos cruzan POI + categoría y se excluyen los que no tienen horario, duración o tipo de gasto; si no queda ninguno, el núcleo devuelve `SIN_CANDIDATOS` con aviso.
- **Guardado y borrado (F0606-05):** guardar siempre en local primero y encolar `itinerario.guardar` con `opId` único (UUID v4); con red se dispara sync inmediato. El estado "Pendiente de sincronizar" se guarda en `estado_sync` y pasa a `ok` con el `servidorId`. Eliminar un itinerario sincronizado encola `itinerario.eliminar`; uno no sincronizado cancela su `guardar` pendiente.
- **UI:** `app/itinerario/{index,nuevo,[id]}.tsx` (Mis itinerarios, formulario/resultado, detalle offline) y `app/ruta/[id].tsx` (ruta, paradas, fecha y "Usar esta ruta"). `RutasDestacadas` en Inicio muestra Trekko Originals, "Mis itinerarios" y "Crear itinerario". Componentes `FormularioItinerario`, `ResultadoItinerario`, `ParadaItem`, `DesgloseCosto`, `AlertasItinerario`; hooks `useGenerarItinerario`, `useGuardarItinerario`, `useItinerarios`, `useRutas`.
- **Sugerencias A1/A2 (F0606-08):** A2 regenera con `permitirDividirDias: true`; A1 ("Ver alternativa") abre la ficha del `poiId` sugerido, porque el contrato no define un parámetro de exclusión.
- **"Usar esta ruta" offline (F0606-07):** se conserva el orden publicado y se calculan costos/tiempos con los helpers puros del núcleo (haversine, horas, tarifa/velocidad/factor); se encola `itinerario.guardar`. Limitación documentada: sin red no se incrementa `usos` ni se guarda `origenRutaId` en el servidor.
- **Paridad (F0606-12):** fixture compartido `packages/itinerario-core/__fixtures__/itinerario-servidor.json` con prefs, config, candidatos y respuesta registrada; prueba de paridad móvil y caso Tabla 27 ($650 / 330 min con factor 1, como BACK04).
- **Haversine (F0505-01 cerrada):** se eliminó la copia de `features/mapa/services/cercania.service.ts`; el mapa y sus pruebas importan `haversineMetros`/`RADIO_TIERRA_M` de `@trekko/itinerario-core`.
- **i18n y configuración:** cadenas nuevas en `core/i18n/es.ts` (sin literales en JSX) y `core/config/itinerario.ts` reexporta `CONFIG_ITINERARIO_POR_DEFECTO` (sin duplicar valores).

## Motivo
- Ejecutar únicamente FRONT-06 con las decisiones aprobadas por el humano (`1A, 2A, 3A, 4A, 5A, 6A, 7 sí, 8 sí` y los puntos menores 9–13). No se inició FRONT-07 ni se tocó `apps/api`.

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✔
- `corepack pnpm --filter mobile lint` ✔ (con `C:\Program Files\Android\Android Studio\jbr\bin` en `PATH`, F0101-08)
- `corepack pnpm --filter mobile test` ✔ (**54 suites / 271 pruebas**)
- `corepack pnpm --filter mobile exec expo export --platform android` ✔ (bundle Android generado; `dist/` eliminado después)

## Archivos afectados
- `apps/mobile/app/itinerario/{index,nuevo,[id]}.tsx`, `apps/mobile/app/ruta/[id].tsx`
- `apps/mobile/src/features/itinerarios/**` (componentes, hooks, servicios, tipos, formato, validación, pruebas)
- `apps/mobile/src/features/inicio/components/RutasDestacadas.tsx`
- `apps/mobile/src/core/db/{schema,migraciones}.ts`, `modelos/{itinerario,ruta-parada}.ts`, `repositorios/{itinerario-local,cola-sync,ruta-local,index}.ts`
- `apps/mobile/src/core/sync/{sync.service,index}.ts`, `apps/mobile/src/core/config/itinerario.ts`, `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/mapa/services/{cercania.service.ts,__tests__/cercania.test.ts}`
- `apps/mobile/package.json`, `pnpm-lock.yaml`, `.github/workflows/ci.yml`
- `packages/itinerario-core/__fixtures__/itinerario-servidor.json`
- `apps/mobile/test/helpers/fakes-sync.ts`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 17 / FRONT-06 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-06 tal cual, destacando la migración v2 de WatermelonDB, el generador local offline, las rutas Trekko Originals, la unificación con `@trekko/itinerario-core` y las 271 pruebas en verde.
- `docs/PROGRESO.md` pasa a 🟩 (revisado por Humano) con el resumen del paso; `docs/DECISIONES.md` ratifica F0606-01…16 y añade la aprobación final; `AGENTS.md` refleja FRONT-06 aprobado, `main` a punta de `step/FRONT-06` y `step/FRONT-07` creada desde `main`.
- `main` se lleva a punta de `step/FRONT-06` con fast-forward.
- Se crea `step/FRONT-07` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 18 / FRONT-07 (Pulido Fase 1: accesibilidad, robustez, rendimiento y build).**

## Qué se agregó o cambió
- **Accesibilidad (tarea 1, F0707-01/02/06/08):**
  - `core/a11y/anuncios.ts` + `use-anuncio.ts`: anuncio de errores en iOS con `AccessibilityInfo.announceForAccessibility` (Android sigue con `accessibilityLiveRegion`, sin doble locución).
  - `shared/ui/icono.tsx`: los iconos decorativos (`Ionicons`) se ocultan al lector (`accessibilityElementsHidden`/`importantForAccessibility="no-hide-descendants"`); se reemplazaron todos los usos en pantallas y componentes.
  - `Banner` ya no marca todo el contenedor como `accessible`: el mensaje es un nodo `alert` y el botón «Reintentar» queda fuera y enfocable en TalkBack.
  - Se anuncian errores en `Campo`, `CasillaAviso`, `BotonesContacto`, ficha, mapa y banners; pin del mapa a 48 dp y etiqueta a 2 líneas; `Chip` con padding vertical y texto que se reduce sin recortarse.
  - Auditoría por pantalla en `qa/a11y-fase1.md` (auto vs. pendiente de dispositivo) y matriz de contraste ampliada en `contraste.test.ts`.
- **Robustez (tarea 2, F0707-03/04):**
  - Guardas `useRef` de doble envío en `useGenerarItinerario`, `useGuardarItinerario`, `useRuta.usar`, `useItinerarios.eliminar`, `useItinerarioDetalle.eliminar`, cierre de sesión y solicitud de ubicación.
  - «Reintentar» real en detalle de itinerario y ruta; reintento contextual en nuevo itinerario (catálogos, generación o guardado); estado cargando en Mis itinerarios y Trekko Originals; `RutasDestacadas` distingue cargando/vacío/error.
  - Ubicación denegada permanentemente: mensaje específico y «Abrir ajustes» (`Linking.openSettings`) sin repetir un diálogo imposible.
  - Mientras se borra un itinerario, los demás botones de borrado quedan deshabilitados.
  - Matriz y evidencia en `qa/robustez-fase1.md`.
- **Rendimiento (tarea 3, F0707-05):**
  - `FlatList` de Inicio con `initialNumToRender` 12, `maxToRenderPerBatch` 12, `windowSize` 7, `updateCellsBatchingPeriod` 50 ms y `removeClippedSubviews` solo Android (`RENDIMIENTO_LISTA`).
  - Prueba de 300 POIs en pantalla y de filtros; pruebas de cancelación de suscripciones en `usePois`, `useItinerarios` y `useRutasDestacadas`.
  - Protocolo de arranque en frío y límites en `qa/rendimiento-fase1.md` (medición real pendiente de device).
- **EAS y tiendas (tarea 4, F0707-07):**
  - `apps/mobile/eas.json` con perfiles `development` (dev client + APK), `preview` (interno + APK) y `production` (AAB + `autoIncrement`), `appVersionSource: "remote"` y `environment` por perfil. Sin `owner`, `projectId`, URLs ni secretos inventados.
  - `test/eas.test.ts` valida perfiles, APK/AAB, versión remota y ausencia de secretos/URLs; coordenadas de secretos y firma en `qa/eas-checklist.md`.
  - `qa/checklist-tiendas.md` deja icono, splash, capturas, política legal, cuentas y data safety como bloqueantes pendientes; no se generaron activos de marca.
- **Usabilidad (tarea 5, F0707-09):**
  - `qa/guion-usabilidad.md` con 8 tareas (fonda abierta el domingo, itinerario de $800, uso sin conexión…), `qa/sus-plantilla.md` (10 afirmaciones, cálculo 0–100, objetivo ≥ 68) y `qa/sus-resultados.md` vacío para las sesiones reales.
- **E2E (tarea 6, F0707-10):**
  - Flujos Maestro en `qa/e2e/01…03` + `qa/e2e/README.md` (comandos, variables y limitaciones). No se instaló Maestro CLI ni se ejecutaron en device.
  - Equivalente ejecutable en Jest: `flujo-fase1.test.ts` (registro → POI → contacto → generar → guardar offline → sincronizar) con servicios reales y puertos en memoria.
- **Documentación:** `docs/DECISIONES.md` (F0707-01…10), `docs/PROGRESO.md` (FRONT-07 🟨), `AGENTS.md` (estado y trampas), este registro.
- **Sin dependencias nuevas:** `package.json`/`pnpm-lock.yaml` no cambian.

## Motivo
- Ejecutar únicamente FRONT-07 con las decisiones aprobadas por el humano (opción A en los 7 puntos, con las confirmaciones 1A–7A): evidencia local equivalente y validación manual honestamente pendiente para device/EAS/SUS. No se inició QA-01 ni se tocó `apps/api`.

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✔
- `corepack pnpm --filter mobile lint` ✔ (con `C:\Program Files\Android\Android Studio\jbr\bin` en `PATH`, F0101-08)
- `corepack pnpm --filter mobile test` ✔ (**61 suites / 298 pruebas**, 1 snapshot)
- `corepack pnpm --filter mobile exec expo export --platform android --output-dir dist-android` ✔
- `corepack pnpm --filter mobile exec expo export --platform ios --output-dir dist-ios` ✔
- `corepack pnpm --filter mobile exec expo config --type public` ✔ (sin `GOOGLE_MAPS_API_KEY`, `googleMapsHabilitado: false`)
- `dist-android/` y `dist-ios/` eliminados después de la validación.

## Pendiente de validación manual (no se marca como cumplido)
- VoiceOver/TalkBack, fuente al 200 %, áreas táctiles reales y mapas nativos en device.
- `eas build`/`eas submit` con cuenta Expo y firma Apple/Google; instalar `preview` y probarlo.
- SUS con 5–8 usuarios y E2E Maestro en Android/iOS.
- Medición de arranque en frío y 300+ POIs en gama media.

## Archivos afectados
- `apps/mobile/src/core/a11y/{anuncios.ts,use-anuncio.ts}` y pruebas
- `apps/mobile/src/shared/ui/{banner,campo,chip,estado-vacio,icono,index}.tsx` y pruebas/snapshot
- `apps/mobile/src/features/{auth,catalogo,itinerarios,mapa,inicio}/**` (componentes, hooks, servicios, tipos y pruebas)
- `apps/mobile/app/{(tabs)/_layout,(tabs)/inicio,(tabs)/mapa,(tabs)/perfil,poi/[id],itinerario/*,ruta/[id]}.tsx`
- `apps/mobile/eas.json`, `apps/mobile/test/eas.test.ts`
- `qa/{a11y-fase1,robustez-fase1,rendimiento-fase1,eas-checklist,checklist-tiendas,guion-usabilidad,sus-plantilla,sus-resultados}.md`, `qa/e2e/**`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Paso 18 / FRONT-07 — Aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó FRONT-07 tal cual, destacando el cierre de accesibilidad/robustez, la evidencia local (61 suites / 298 pruebas móviles; 261 del API), los perfiles EAS y los artefactos de QA.
- `docs/PROGRESO.md` mantiene FRONT-07 en 🟨 **solo** por la validación manual en device/EAS/usuarios acordada (1A), y registra la revisión humana; `docs/DECISIONES.md` ratifica F0707-01…13 y añade la aprobación final; `AGENTS.md` refleja FRONT-07 aprobado, `main` a punta de `step/FRONT-07` y `step/QA-01` creada desde `main`.
- `main` se lleva a punta de `step/FRONT-07` con fast-forward.
- Se crea `step/QA-01` desde `main` y queda lista, sin iniciar su implementación.
- No hubo cambios de código ni de pruebas tras la revisión.

## Motivo
- Protocolo 00 §1: revisión humana → registro → merge → recién entonces se lanza el siguiente paso.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `AGENTS.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-11-25 — Verificación manual de Fase 1 en el emulador `Medium_Phone_API_37.0` (sin paso de implementación).**

## Qué se agregó o cambió
- **Sin cambios de código ni de specs.** Se puso a punto el worktree `C:\trekko-run` (rama `main` en `4c0dfe6`, FRONT-07 mergeado) para probar la app completa.
- Worktree: `corepack pnpm install --frozen-lockfile` (el lockfile era posterior al último install del worktree), compilación de `@trekko/contracts` y `@trekko/itinerario-core` (`dist` no existía en este worktree) y `apps/mobile/.env` con `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.
- Base de datos: `trekko_dev` con 3 migraciones (DB-01/02/04), 12 POIs `[DEMO]`, 5 municipios, 6 categorías y las 2 rutas de **Trekko Originals** (`Centro de Aguascalientes` 813.33 MXN/199 min y `Sabores de Calvillo` 393.73 MXN/214 min); `db:migrate` sin pendientes y `seed:dev` idempotente (0 insertados).
- Se reinició **Metro** (`expo start` desde el worktree) porque el proceso anterior era previo a FRONT-06 y no tenía en caché `@trekko/itinerario-core`; el bundle Android (1 883 módulos) y el esquema local **v2** de WatermelonDB se generaron sin errores.
- **No hizo falta recompilar el APK**: las dependencias nativas no cambiaron después del build de FRONT-05/hotfix (FRONT-06/07 solo añaden JS y el paquete puro `@trekko/itinerario-core`); se recargó el bundle desde Metro. APK `com.trekko.app` 0.1.0 ya instalado en `emulator-5554`.
- Verificación en device con `uiautomator`: login real con usuario de prueba → Inicio con 12 POIs y 2 rutas Originals; ficha de POI con descripción/horario; detalle de ruta con paradas y botón «Usar esta ruta»; pestaña Mapa con el aviso esperado por falta de clave; Perfil con cierre de sesión; generación de itinerario **online** ($150/45 min) y **sin conexión** (datos `svc data disable`, «Calculado sin conexión», 4 lugares guardados / 8 omitidos).
- Usuario de prueba creado para esta sesión: `demo.fase1@trekko.test` / `TrekkoDemo2026` (rol `explorador`). Se creó por API (`POST /auth/register`), no por seed.
- `git status` del worktree limpio al terminar: `expo start` regenera `apps/mobile/expo-env.d.ts` y crea `apps/mobile/.gitignore`; ambos se revirtieron/eliminaron para no ensuciar el worktree.

## Motivo
- Dejar evidencia reproducible de que la app de Fase 1 arranca y opera en el emulador sin cambios de código, y documentar las dos limitaciones que el humano debe conocer al probar.

## Observaciones (no son bugs nuevos)
- **Mapa sin teselas:** no hay `GOOGLE_MAPS_API_KEY` en `apps/mobile/.env`; desde F0505-12 la pestaña muestra «El mapa no está disponible en este build» en lugar de tumbar la app. Para ver el mapa hay que definir la clave y regenerar el bundle/APK.
- **Itinerarios offline:** la generación local solo usa POIs con **detalle** cacheado (`GET /pois/:id`, abrir la ficha). Con solo el resumen E-08, el resultado sale vacío con «N lugares omitidos por falta de datos» (comportamiento documentado en F0404-03/FRONT-06). Para probar offline hay que abrir antes 3–4 fichas.

## Archivos afectados
- `MODIFICACIONES.md` (esta entrada)
- Entorno (no versionado): `C:\trekko-run` (install + `dist` de contratos/núcleo), procesos de Metro/API, datos de `trekko_dev` (usuario de prueba)

---

## Fecha y Paso/Spec
**2026-11-25 — Rediseño visual (rama `feat/ui-redesign`) — Etapa 1: análisis de Stitch y creación de `docs/DESIGN.md`.**

## Qué se agregó o cambió
- **Rama aislada `feat/ui-redesign` creada desde `main`** (commit 4c0dfe6, punta de FRONT-07/QA-01); las ramas `step/*` no se tocan. Antes de empezar se comprometió aparte el registro previo sin confirmar de la verificación en emulador (commit 982eb1e, solo bitácora).
- **`docs/DESIGN.md` (nuevo)**: referencia permanente del sistema de diseño con la dirección visual ("exploración con profundidad"), traducción de color Stitch→Trekko, tokens aditivos, escala tipográfica, sombras, radios, anatomía de tarjetas/botones/chips/badges/placeholder/barra flotante/timeline, reglas de adaptación por pantalla (Login/Registro, Inicio, Ficha de POI, Mapa, Trekko Originals, Itinerarios, Perfil), descartes explícitos e invariantes de accesibilidad/pruebas.
- **Análisis de `docs/specs/FRONT/stitch_mobile_app_visual_redesign/`** (5 mockups: inicio, detalle de ruta, detalle de hospedaje, crear itinerario, detalle de destino), sobre sus `code.html` (CSS completo). **Los `screen.png` no se pudieron inspeccionar: el modelo de esta sesión no recibe imágenes** (limitación ya documentada en la bitácora del 2026-11-25).
- **Decisiones registradas en `docs/DECISIONES.md` (UI01-01…UI01-11)**, destacando: navy de Stitch descartado (ancla `azulProfundo #0A3641`); token aditivo `colores.fondo #FAF8F5` sin tocar `blancoHueso #F8F9FA` (contrato FRONT-01); tokens `verdeSuave`/`superficieSuave` con AA calculado; sombras teñidas de azul en 2 niveles; rol tipográfico `etiqueta`; ficción de Stitch descartada (eventos, reservas, notificaciones, formulario ficticio); degradados aplazados (sin `expo-linear-gradient`); barra flotante con Perfil desacoplado manteniendo `PESTANAS`; placeholder elegante obligatorio para fotos ausentes.
- **Sin cambios de código ni de pantallas en esta etapa.** La Etapa 2 (aplicación por bloques: `core/theme`+`shared/ui` → barra de pestañas y Auth → Inicio y Ficha → Mapa e Itinerarios) queda pendiente de aprobación del humano.

## Motivo
- Instrucción explícita del humano: rediseño visual en dos etapas, con `docs/DESIGN.md` como referencia permanente, rama aislada desde `main`, identidad de marca intacta, `testID`s/accesibilidad sin cambios y las 298 pruebas en verde.

## Archivos afectados
- `docs/DESIGN.md` (nuevo), `docs/DECISIONES.md` (sección UI01-01…11), `MODIFICACIONES.md` (esta entrada)

---

## Fecha y Paso/Spec
**2026-11-25 — Rediseño visual (rama `feat/ui-redesign`) — Etapa 2: aplicación por bloques (aprobada por el humano).**

## Qué se agregó o cambió
- **Bloque A — Núcleo** (commit `c0d1834`): `core/theme/tokens.ts` con tokens **aditivos** (`colores.fondo #FAF8F5`, `verdeSuave #E6F7F0`, `superficieSuave #F0EDE6`, `elevacion.tarjeta/flotante`, `radio.imagen 24`, `tipografia.etiqueta`, `tema.elevacion`) sin tocar ningún valor existente; `Pantalla` con lienzo cálido y nueva prop opcional `pie` (barra de acción fija fuera del scroll, con área segura inferior); `Tarjeta` y `Banner` con sombra suave + hairline; `Campo` de fondo suave sin borde (el error sí se marca) y nueva prop `icono`; `EstadoVacio` con círculo suave; **componente nuevo `SinFoto`** (placeholder elegante: fondo suave + icono de categoría + etiqueta, DESIGN §6.7) con prueba propia; `_layout` raíz sobre `colores.fondo`; matriz de `contraste.test.ts` ampliada con 8 combinaciones nuevas (todas AA ≥ 5:1).
- **Bloque B — Pestañas y Auth** (commit `b5c1044`): barra de navegación **flotante tipo píldora** con las tres primeras pestañas en cápsula y **Perfil circular desacoplado** (patrón Stitch, DESIGN §6.10) vía `tabBar` personalizado de expo-router (API real `navigateToTab`/`insets`; `PESTANAS`, orden y etiquetas intactos; rol `tab` + estado `selected` en cada botón; `pointerEvents box-none` para que el mapa reciba toques en el hueco); bloques de marca en Login/Registro (círculo verde suave + nombre desde i18n).
- **Bloque C — Inicio y Ficha** (commit `b615dd5`): `PoiTarjeta` con bloque de categoría (48 dp, icono por slug) y *eyebrow* de categoría en versalitas verdes; `EstadoAbierto` como insignia suave por estado; `Buscador` con lupa; `FiltrosPoi` con panel elevado y secciones con *eyebrows*; `RutasDestacadas` (Trekko Originals) con bloque de icono y costo destacado; lista de Inicio con padding para la barra flotante; **ficha `poi/[id]` con héroe** (foto principal con radio 24 o `SinFoto` cuando no hay foto — regla del humano), botón "volver" circular sobre el héroe, insignia "Destacado" sobre la imagen, costo en verde `700` y resto de fotos como tira horizontal.
- **Bloque D — Mapa, Itinerarios y Perfil** (commit `462fb4a`): `ParadaItem` y `ResultadoItinerario` con **timeline vertical verde** (línea guía continua + punto por parada, DESIGN §6.11); bloques de resumen elevados; `FormularioItinerario` en tarjeta elevada con secciones *eyebrow*; pantalla de ruta con **barra de acción inferior fija** (`Pantalla pie`: costo/duración + "Usar esta ruta") y timeline de paradas sobre tarjetas suaves; hoja del mapa con radio 24 y `elevacion.flotante`; marco del mapa con radio de héroe; `EstadoSync` como insignia suave; perfil con avatar y espaciador para la barra flotante.
- **Sin cambios en:** `@trekko/contracts`, `core/{db,sync,api,auth,conectividad}`, `services/`, repositorios, hooks, `testID`s y etiquetas de accesibilidad. Cero literales nuevos en JSX: los valores técnicos nuevos son constantes (`ICONOS.buscador/volver` en catálogo, `ICONO_CATEGORIA`, `ICONOS.brujula/persona` en auth).
- **Snapshot de `PoiTarjeta` regenerado dos veces con intención** (Bloque A: elevación de la tarjeta; Bloque C: nueva anatomía) — decisión UI01-10; los `testID`s y la etiqueta accesible de la tarjeta no cambiaron.
- El bundle de `expo export` se generó solo para validar Metro y **no** quedó versionado (se enmendó el commit del Bloque D, que lo había capturado por accidente al resolver la ruta de salida dentro de `apps/mobile`).

## Motivo
- Etapa 2 aprobada por el humano ("Sí, aplica los 4 bloques"): aplicar `docs/DESIGN.md` en 4 bloques con validación `typecheck → lint → test` en cada uno, manteniendo `main` intacto.

## Validación ejecutada
- **Baseline previo a cualquier cambio:** `typecheck` ✔, `lint` ✔, `test` ✔ (**61 suites / 298 pruebas / 1 snapshot**).
- **Bloque A:** ✔ ✔ ✔ — **62 suites / 308 pruebas** (298 previas + 2 de `SinFoto` + 8 filas de contraste; snapshot de `PoiTarjeta` actualizado a propósito).
- **Bloque B:** ✔ ✔ ✔ (308).
- **Bloque C:** ✔ ✔ ✔ (308; snapshot de `PoiTarjeta` actualizado de nuevo).
- **Bloque D:** ✔ ✔ ✔ (308) y `expo export --platform android` ✔ (1 734 módulos, bundle 3.8 MB; salida eliminada).
- Se usó el `PATH` con `jbr\bin` (F0101-08) para `lint`/`test`.

## Archivos afectados
- `apps/mobile/src/core/theme/tokens.ts`, `apps/mobile/src/core/a11y/__tests__/contraste.test.ts`
- `apps/mobile/src/shared/ui/{pantalla,tarjeta,campo,banner,estado-vacio,index}.tsx`, `apps/mobile/src/shared/ui/sin-foto.tsx` (nuevo) y `__tests__/sin-foto.test.tsx` (nuevo), snapshot de `PoiTarjeta`
- `apps/mobile/app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(auth)/{login,registro}.tsx`, `app/poi/[id].tsx`, `app/ruta/[id].tsx`, `app/itinerario/index.tsx`
- `apps/mobile/app/(tabs)/{inicio,mapa,perfil}.tsx`
- `apps/mobile/src/features/{catalogo, inicio, itinerarios, mapa, auth}/**` (componentes y tipos indicados arriba; sin tocar servicios/hooks/repositorios)
- `MODIFICACIONES.md`, `docs/DECISIONES.md` (estado de UI01)

---

## Fecha y Paso/Spec
**2026-12-06 — Rediseño Figma Fase 1 (rama `feat/ui-redesign`) — UI-01, paso 1: registro.**

## Qué se agregó o cambió
- **Registro del paso `UI-01`** en `docs/PROGRESO.md` (🟨, en curso) con las decisiones `UI-01-01…11` en `docs/DECISIONES.md`.
- **Nota en `docs/DESIGN.md`** (sin reescribir el documento): la navegación de §6.10 y UI01-08 queda superada por UI-01.
- Sin cambios de código en este paso.

## Motivo
- Instrucción del humano: aplicar el diseño de las 17 pantallas de `Downloads/Trekko-Fase1-Android` por bloques, con registro propio y `DESIGN.md` como referencia que no se reescribe.

## Archivos afectados
- `docs/PROGRESO.md`, `docs/DECISIONES.md`, `docs/DESIGN.md` (solo nota), `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-06 — Rediseño Figma Fase 1 (rama `feat/ui-redesign`) — UI-01, bloques 1–6 (aplicación del diseño y registro).**

## Qué se agregó o cambió
- **Bloque 1 — componentes compartidos** (`614260c`): `shared/ui/cabecera.tsx` (volver circular + título), `insignia.tsx` (píldora informativa no interactiva) y `progreso-pasos.tsx` (asistente «PASO n DE N»).
- **Bloque 2 — navegación** (`46fe796`): pestañas Inicio · Directorio · Itinerario + Cuenta. `app/(tabs)/grupos.tsx` se elimina; `app/(tabs)/mapa.tsx` pasa a `app/mapa.tsx` (ruta de pila); `app/itinerario/index.tsx` pasa a `app/(tabs)/itinerario.tsx`; nueva `app/(tabs)/directorio.tsx`. `PESTANAS` y las cadenas de pestañas se actualizan (UI-01-02).
- **Bloque 3 — Inicio y Directorio** (`9492751`): Inicio con chips, carrusel «Lugares para descubrir», Trekko Originals y «Dónde hospedarte»; Directorio con conteo y filas (`PoiFila`, nuevo). Los `testID` `inicio-*` se conservan.
- **Bloque 4 — Ficha de POI y detalle de ruta** (`69cc372`): ficha con insignia de categoría, dirección bajo el título, tarjeta de ubicación y barra con «Guardar» deshabilitado + contacto. Detalle de ruta con marcador de tipo, estadísticas, tarjeta de mapa en espera y barra con «Usar esta ruta» (fecha conservada) y dos acciones deshabilitadas.
- **Bloque 5 — Itinerarios** (`ac0da06`): asistente de 4 pasos sobre `FormularioItinerario` (mismos campos y validaciones), revisión con días y destinos (`ResultadoItinerario`), pestaña con estado vacío y tarjetas, detalle guardado con «Editar paradas», y edición Edición 01–05 (`app/itinerario/editar/[id].tsx` + `EditorItinerario`, mock con TODO).
- **Bloque 6 — Cuenta** (`0c976b6`): menú de Cuenta con avatar de iniciales, filas sin contrato deshabilitadas y «Cerrar sesión» conservado.
- Nuevas pruebas: `shared/ui/__tests__/cabecera-insignia-pasos.test.tsx`, `catalogo/components/__tests__/PoiFila.test.tsx`, `inicio/__tests__/directorio.test.tsx`. `inicio.test.tsx` y `FormularioItinerario.test.tsx` reescritas para el nuevo comportamiento.

## Motivo
- Instrucción del humano: aplicar las 17 pantallas de `Downloads/Trekko-Fase1-Android` por bloques, con validación en cada uno y `CAMBIOS_DISENO.md` como relevo para DeepSeek.

## Validación ejecutada (`corepack pnpm --filter mobile …`, con `PATH` a `jbr\bin`)
| Bloque | typecheck | lint | jest |
|---|---|---|---|
| 1 | ✔ | ✔ | `src/shared/ui`: 11 suites / 28 pruebas |
| 2 | ✔ | ✔ | 63 suites / 310 pruebas |
| 3 | ✔ | ✔ | 65 suites / 321 pruebas (tras regenerar `.expo/types` con `expo start` breve) |
| 4 | ✔ | ✔ | 65 suites / 321 pruebas |
| 5 | ✔ | ✔ | 65 suites / 324 pruebas |
| 6 | ✔ | ✔ | 65 suites / 324 pruebas; `expo export --platform android` ✔ |

## Archivos afectados
- Ver `CAMBIOS_DISENO.md` (lista completa con la imagen de Figma aplicada en cada archivo).
- `docs/PROGRESO.md`, `docs/DECISIONES.md` (UI-01-12…19), `MODIFICACIONES.md`, `apps/mobile/eslint.config.mjs`.

---

## Fecha y Paso/Spec
**2026-12-06 - Cierre de pendientes visuales de `feat/ui-redesign` - UI-01, continuación (banner, `danger`, perfil y TODOs).**

## Qué se agregó o cambió
- **Boton `danger`:** nueva variante roja en `shared/ui/boton.tsx`; «Quitar» y «Quitar parada» de la edición la usan (UI-01-20).
- **Banner «Itinerario guardado» (UI-01-17):** `Banner` admite `etiquetaCerrar`/`onCerrar`. `app/itinerario/nuevo.tsx` navega a `/itinerario?guardado=1`; la lista muestra el aviso y limpia el parámetro (UI-01-21).
- **Editar perfil (E-06):** `AuthService.actualizarPerfil` hace `PATCH /perfil`; `actualizarUsuarioSesion` refresca SecureStore + Zustand; hook `useActualizarPerfil` (validación 2–80 y doble envío); pantalla `app/perfil/editar.tsx`. La pestaña Cuenta muestra «Perfil actualizado» al volver (UI-01-22).
- **Pantallas informativas:** `app/informacion.tsx` para Guardados, Ayuda, Cuenta e información y Acerca de. «Cuenta» pinta correo, roles, modo y verificación reales; «Acerca» usa la versión de `expo-constants` y enlaza al aviso de privacidad (UI-01-23).
- **Sugerencias reales en la edición:** `useSugerenciasParada` lee la caché local, filtra por municipio, excluye paradas existentes y exige duración; `EditorItinerario` recibe las alternativas (UI-01-24). Se eliminan los datos mock.
- **Los 16 `TODO: Conectar con DeepSeek` se resolvieron:** se conectó lo que tiene contrato/datos (perfil, cuenta, sugerencias) y se dejó comentario de contrato pendiente donde no lo hay (PATCH de E-14, favoritos, autor del POI, mapa por parada, ritmo/entorno/transporte).
- **`apps/mobile/expo-env.d.ts`:** restaurado a la versión versionada con la nota de CI (el CLI lo había reescrito). No se toca `docs/specs/`.

## Motivo
- Instrucción del humano: completar los pendientes visuales, revisar los 16 TODO y actualizar `CAMBIOS_DISENO.md`/`PROGRESO.md` sin tocar `docs/specs` ni el trabajo previo de UI-01.

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✅
- `corepack pnpm --filter mobile lint` ✅ (con `jbr\bin` en el `PATH`)
- `corepack pnpm --filter mobile test` ✅ **66 suites / 328 pruebas**
- `expo export --platform android` ✅
- `.expo/types/router.d.ts` regenerado para las rutas nuevas (`/informacion`, `/perfil/editar`).

## Archivos afectados
- `apps/mobile/src/shared/ui/{boton,banner}.tsx`, `app/(tabs)/{itinerario,perfil}.tsx`, `app/perfil/editar.tsx`, `app/informacion.tsx`, `app/itinerario/{nuevo.tsx,editar/[id].tsx}`, `app/{poi,ruta}/[id].tsx`, `src/core/auth/sesion.store.ts`, `src/core/i18n/es.ts`, `src/features/auth/**`, `src/features/itinerarios/**`, `apps/mobile/expo-env.d.ts`, pruebas del perfil y del hook.
- `CAMBIOS_DISENO.md`, `docs/PROGRESO.md`, `docs/DECISIONES.md` (UI-01-20…24), `MODIFICACIONES.md`.

---

## Fecha y Paso/Spec
**2026-12-06 - Limpieza de Inicio + catálogo ampliado + auditoría del generador (CAT-01…05).**

## Qué se agregó o cambió
- **Inicio/Directorio (UI-01-25):** se retiran «Mis itinerarios», «Crear itinerario» y «Ver en el mapa». La creación/gestión queda solo en la pestaña Itinerario; el mapa deja de tener entrada en la navegación principal. Se actualizaron `inicio.test.tsx` y `directorio.test.tsx` sin tocar los `testID` de Itinerario.
- **Catálogo (CAT-01…04):** se elimina `pois-demo.ts` y se crea `apps/api/src/database/seeds/pois/` con `perfiles.ts` (datos locales por municipio), `generador.ts` (100 lugares deterministas por municipio) e `index.ts` (inserción idempotente por `nombre + municipio_id`, limpieza de legado `[DEMO]`). Total: **500 lugares** (Aguascalientes, Calvillo, Real de Asientos, San José de Gracia y Pabellón de Hidalgo), con fotos públicas de Picsum, coordenadas aproximadas, costos/duraciones/horarios y sin etiquetas demo.
- **Rutas Originals:** ahora usan lugares del catálogo real (Catedral, Mercado Terán, Jardín de San Marcos; Parroquia de Calvillo, Museo de la Guayaba, Presa de Malpaso) y actualizan la descripción de rutas ya existentes.
- **Generador (CAT-05):** se corrigió `generarLocal` para filtrar los POIs por `municipioId`; con el catálogo ampliado, un itinerario de un municipio podía mezclar lugares de otro. Se añadieron pruebas con 100 candidatos en el núcleo y 100+100 en el móvil, verificando que no se duplican paradas.
- **Seed de desarrollo:** `seed:dev` aplicado sobre `trekko_dev` (497 nuevos + 3 existentes; 509 filas, 0 con `[DEMO]`, 0 sin fotos). La diferencia son los 12 registros legado saneados (no se borran por FKs de rutas/itinerarios).
- **Pruebas:** `seeds-f1.e2e-spec.ts` ahora exige 100 por municipio, sin demo, con fotos y coordenadas ≤0.03°; limpia el catálogo en `afterAll` para no contaminar catálogo/radio.

## Motivo
- Instrucción del humano: limpiar la navegación de Inicio, sustituir el catálogo demo por ~100 lugares por municipio con fotos y auditar el generador con el catálogo ampliado.

## Validación ejecutada
- `corepack pnpm --filter api typecheck` ✅ / `lint` ✅ / `test` ✅ **28 suites / 261 pruebas** + núcleo **3 suites / 18 pruebas**
- `corepack pnpm --filter mobile typecheck` ✅ / `lint` ✅ / `test` ✅ **66 suites / 330 pruebas**
- `seed:dev` sobre `trekko_dev`: 500 del catálogo + 12 legado saneados; `[DEMO]` = 0.
- Fotos verificadas con `GET https://picsum.photos/seed/trekko-aguascalientes-0/800/600` → 200 `image/jpeg`.

## Archivos afectados
- `apps/api/src/database/seeds/pois/**` (nuevo), `seeds/index.ts`, `seeds/rutas-originals.ts`, `seeds/pois-demo.ts` (eliminado), `modules/catalogo/dto/poi-resumen.dto.ts`, `test/seeds-f1.e2e-spec.ts`.
- `apps/mobile/app/(tabs)/{inicio,directorio}.tsx`, `src/features/inicio/components/RutasDestacadas.tsx`, `src/core/i18n/es.ts`, `src/features/itinerarios/services/generador-local.service.ts` y sus pruebas.
- `packages/itinerario-core/__tests__/generar-itinerario.spec.ts`.
- `CAMBIOS_DISENO.md`, `docs/PROGRESO.md`, `docs/DECISIONES.md` (UI-01-25, CAT-01…05), `MODIFICACIONES.md`.

---

## Fecha y Paso/Spec
**2026-12-06 - Detalle de Ruta: actualización visual y guía de datos pendientes (UI-01, continuación).**

## Qué se agregó o cambió
- Se reorganizó `app/ruta/[id].tsx` para acercarlo a la referencia móvil: portada con respaldo `SinFoto`, botón volver superpuesto, datos disponibles en tarjetas, timeline, autor, mapa de respaldo y acciones inferiores.
- Se conservaron los estados, el flujo de fecha de «Usar esta ruta», las navegaciones y los `testID` existentes.
- Los datos ausentes (portada, categoría de ruta, ubicación legible, alias, horario/traslado y coordenadas del mapa) quedaron señalados con comentarios `TODO: Conectar con DeepSeek`; no se añadieron datos ficticios.
- Se añadió `GUIA_DB_DISENO.md` con el estado actual y una propuesta de campos, DTOs/endpoints, seeds y migración offline-first. No se modificaron tablas, contratos ni endpoints.
- Se añadieron pruebas de pantalla para el respaldo visual, la fecha de uso y la navegación a la ficha de POI. `docs/PROGRESO.md` conserva UI-01 como pendiente de revisión visual humana.

## Motivo
- Ajustar únicamente la presentación del Detalle de Ruta a la referencia entregada, manteniendo el comportamiento Fase 1 y documentando los requisitos de datos que requieren aprobación e implementación posterior.
- La propuesta de `GUIA_DB_DISENO.md` no sustituye decisiones aprobadas ni inicia migraciones.

## Validación ejecutada
- `corepack pnpm --filter mobile typecheck` ✅
- `corepack pnpm --filter mobile lint` ✅ (con `jbr\bin` en el `PATH`)
- `corepack pnpm --filter mobile exec jest --runInBand src/features/itinerarios/__tests__/ruta-detalle.test.tsx` ✅ **1 suite / 2 pruebas**
- `git diff --check` ✅

## Archivos afectados
- `apps/mobile/app/ruta/[id].tsx`
- `apps/mobile/src/features/itinerarios/__tests__/ruta-detalle.test.tsx`
- `GUIA_DB_DISENO.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — UI-02: carga incremental del Directorio y portada de POI.**

## Qué se agregó o cambió
- El Directorio conserva los filtros, el conteo completo y el orden local, pero entrega los POIs visibles en lotes de 20. Cambiar los filtros reinicia la lista y su desplazamiento; se mantienen `FlatList`, testIDs, estados vacíos, refresh y navegación.
- `imagenUrl` llega en los resúmenes E-08/E-10 y el resumen embebido en E-09 desde la primera foto almacenada. La caché actualiza la portada en `fotos_json` sin borrar fotos de detalle cuando el campo se omite; `null` representa ausencia.
- En respuesta a la carga lenta observada al sincronizar el catálogo (509 POIs activos en el servidor; la caché avanzó de 358 a 467 mientras el cursor seguía sin actualizarse), el pull móvil aplica cada página E-10 (hasta 50 registros) con una única transacción `database.write` + `database.batch`, agrupando altas, actualizaciones y bajas sin cambiar el cursor ni la paginación REST. Ajuste autorizado por el humano.
- Se añadieron pruebas de portada, lote incremental, reinicio por filtro, conteo y ausencia/preservación de fotos. No se modificaron migraciones, seeds ni datos de ruta.

## Motivo
- Ejecutar el alcance aprobado de UI-02, mantener la interfaz y el uso offline, y evitar renderizar de una vez todas las filas visibles del Directorio. No se afirma una mejora medida en dispositivo.

## Validación ejecutada
- API: `typecheck`, `lint`, `lint:arch`, `build` y `test/catalogo.e2e-spec.ts` ✅
- Móvil: `typecheck`, `lint` y `test` ✅ **68 suites / 336 pruebas**; prueba dirigida del Directorio ✅ **7 pruebas**.
- Optimización de sync: typecheck móvil ✅, ESLint dirigido ✅ y 8 pruebas dirigidas ✅. Prueba de 509 POIs: 11 lotes (10 páginas de 50 y una de 9); el test del repositorio comprueba una sola escritura y un `batch` para 50 deltas. Aún no se ha medido la mejora en device.
- API ya activo, sin reinicio: `/health` → 200; `/docs-json` publica `PoiResumenDto.imagenUrl` como nullable.
- `git diff --check` ✅

## Archivos afectados
- `docs/specs/FRONT/UI-02_Directorio_Incremental_y_Portada_POI.md`, `docs/specs/CONTRATO_API_REST.md`, `packages/contracts/src/tipos/pois.ts`
- `apps/api/src/modules/catalogo/{repositories/poi.repository.ts,services/catalogo.service.ts,dto/poi-resumen.dto.ts}`, `apps/api/test/catalogo.e2e-spec.ts`
- `apps/mobile/app/(tabs)/directorio.tsx`, `apps/mobile/src/features/catalogo/types.ts`, `apps/mobile/src/core/db/repositorios/poi-local.repo.ts` y sus pruebas, `apps/mobile/src/features/inicio/__tests__/directorio.test.tsx`
- `apps/mobile/src/core/sync/sync.service.ts`, `apps/mobile/src/core/sync/__tests__/sync.pull.test.ts`, `apps/mobile/test/helpers/fakes-sync.ts`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — GEN-01: límites y preferencias del generador de itinerarios.**

## Qué se agregó o cambió
- El núcleo compartido hace cumplir el presupuesto total considerando visitas, traslados y hospedaje, también después de dividir una propuesta en dos días. El hospedaje solo se agrega cuando el costo de toda la propuesta queda dentro del tope.
- La duración ingresada limita el total de actividades y traslados de todas las jornadas. Al dividir, se buscan dos jornadas equilibradas y no se conserva una división que exceda el máximo.
- Se habilitaron ambiente y medio de transporte en el asistente sin rediseñar su estructura. Los modos aplican estimaciones por coordenadas: auto conserva su configuración, transporte público estima 20 km/h y $12 MXN por tramo, y a pie 4.5 km/h y $0. La interfaz aclara que no es navegación ni confirma disponibilidad.
- E-10 incluye horario y duración opcionales; el móvil hace un pull completo de respaldo una sola vez, luego vuelve al cursor delta, y cachea esos campos sin borrarlos cuando recibe deltas antiguos.
- Se corrigió el dato esperado de duración del fixture de catálogo (90 minutos) y se retiró la salida de depuración temporal de la e2e.

## Motivo
- Atender los límites de presupuesto/duración y las preferencias solicitadas, además de permitir que el generador offline evalúe horarios y duración de POIs aún no abiertos en la app.

## Validación ejecutada
- API: `typecheck`, `lint`, `lint:arch`, `build` y `test` ✅; **28 suites / 261 pruebas**.
- Núcleo compartido: `test` ✅; **3 suites / 19 pruebas**.
- E2E API dirigidas de catálogo y rutas ✅; **52 pruebas**.
- Móvil: `typecheck`, `lint` y pruebas dirigidas de formulario, resultado, generador local, sync y caché POI ✅; **5 suites / 34 pruebas**.
- `git diff --check` ✅
- GEN-01 queda pendiente de aprobación humana; las estimaciones de transporte requieren datos reales antes de presentarse como navegación o costo definitivo.

## Archivos afectados
- `docs/specs/FRONT/GEN-01_Generador_Itinerarios.md`, `docs/specs/BACK/BACK-04_Modulo_Rutas_e_Itinerarios.md`, `docs/specs/FRONT/FRONT-06_Itinerarios_y_Modo_Offline.md`, `docs/specs/CONTRATO_API_REST.md`, `docs/DECISIONES.md`, `docs/PROGRESO.md`
- `packages/contracts/src/tipos/{itinerarios,pois}.ts`, `packages/itinerario-core/src/{generar-itinerario,tipos}.ts` y sus pruebas/fixture
- `apps/api/src/modules/{catalogo,rutas}/**` y `apps/api/test/{catalogo,rutas}.e2e-spec.ts`
- `apps/mobile/src/core/{db/repositorios/poi-local.repo.ts,sync/sync.service.ts,i18n/es.ts}` y pruebas relacionadas
- `apps/mobile/src/features/itinerarios/**`

---

## Fecha y Paso/Spec
**2026-12-07 — WEB-01: especificación del panel administrativo web (sin implementación).**

## Qué se agregó o cambió
- Se creó `docs/specs/WEB/WEB-01_Panel_Administrativo.md` con alcance para una SPA React/Vite independiente, administración de cuentas, POIs, reportes e itinerarios, autenticación admin existente y actualización de contadores cada 10 segundos.
- Se añadió WEB-01 al índice de especificaciones y al tablero de progreso; queda bloqueado hasta la aprobación de QA-01 H4 y BACK-11.
- Se registraron las decisiones confirmadas por el usuario. No se modificó código, API, móvil, migraciones, seeds ni credenciales.

## Motivo
- Convertir la solicitud del panel en un paso verificable sin inventar operaciones sobre datos que la API de Fase 1 todavía no expone ni saltar el flujo de aprobación spec-driven.
- La cuenta activa se define como `estado='activa'`; los itinerarios listados son los no eliminados (`deleted_at IS NULL`). El humano confirmó que las cuentas son de solo lectura, las sanciones se aplican vía reportes y se pueden validar o descartar reportes abiertos.

## Validación ejecutada
- Revisión manual de consistencia con `00`, `01`, DB-07, BACK-11 y `CONTRATO_API_REST`.
- No se ejecutan pruebas: cambio únicamente documental.
- Se preservaron todos los cambios preexistentes del worktree; no se leyó `apps/mobile/.env`.

## Archivos afectados
- `docs/specs/WEB/WEB-01_Panel_Administrativo.md`
- `docs/specs/00_LEEME_INDICE_Y_PROTOCOLO.md`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — WEB-01: aprobación humana del alcance.**

## Qué se agregó o cambió
- Se registró la aprobación de la especificación WEB-01 en el documento del paso y en `docs/PROGRESO.md`.
- No se inició la implementación porque QA-01 H4 aún no está aprobado y BACK-11 sigue pendiente; hacerlo ahora incumpliría la regla de fases.

## Archivos afectados
- `docs/specs/WEB/WEB-01_Panel_Administrativo.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — QA-01 H2: corte de verificación local.**

## Qué se agregó o cambió
- Se ejecutó el corte H2 sin corregir hallazgos, conforme al protocolo QA-01.
- API: 28 suites/261 pruebas; núcleo: 3 suites/19 pruebas; ambas verificaciones pasan.
- Móvil: 67/68 suites y 340/341 pruebas; falla el test de payload de itinerario por diferencias `ambiente`/`medioTransporte`.
- `pnpm audit --prod --audit-level high` detectó 1 crítica y 2 altas en una dependencia transitiva de producción. El corte H2 queda NO APROBADO; detalle en `qa/reportes/QA-01_H2_2026-12-07.md`.
- No se modificó código ni se ejecutó gitleaks sobre el worktree para no acceder al `.env` local.

## Archivos afectados
- `qa/reportes/QA-01_H2_2026-12-07.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — SEC-01: spec de remediación (sin implementación).**

## Qué se agregó o cambió
- Se creó `docs/specs/SEC/SEC-01_Remediacion_H2.md` para corregir, en un paso separado, el advisory de `cross-spawn` y el test móvil desactualizado registrado por QA H2.
- Se fijó como propuesta el override exacto `cross-spawn@7.1.1`, sin actualización general de dependencias; el cambio del test queda condicionado a la aprobación de GEN-01.
- SEC-01 queda pendiente de aprobación. No se modificó código, lockfile ni `.env`.

## Archivos afectados
- `docs/specs/SEC/SEC-01_Remediacion_H2.md`
- `docs/specs/00_LEEME_INDICE_Y_PROTOCOLO.md`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — SEC-01: implementación y validación local.**

## Qué se agregó o cambió
- Se aplicó `pnpm.overrides.cross-spawn = 7.1.1` y se actualizó el lockfile con Corepack/pnpm; no se cambiaron TypeORM ni otras versiones directas.
- Se actualizó únicamente la expectativa del test de parámetros de itinerario para incluir `ambiente: 'combinado'` y `medioTransporte: 'auto'`.
- Se registró la evidencia y se marcó SEC-01 listo para revisión humana. QA-01 H2 permanece NO APROBADO; no se alteró el reporte histórico ni se ejecutó gitleaks sobre el worktree.

## Validación ejecutada
- `corepack pnpm audit --prod --audit-level high`: exit 0; 10 moderadas, ninguna alta/crítica.
- Móvil: typecheck y lint verdes; 68 suites y 341 pruebas verdes.
- API: typecheck, lint, lint:arch y build verdes; 28 suites/261 pruebas API y 3 suites/19 pruebas del núcleo verdes.
- `git diff --check`: sin errores de whitespace.

## Archivos afectados por SEC-01
- `package.json`, `pnpm-lock.yaml`
- `apps/mobile/src/features/itinerarios/__tests__/validacion.test.ts`
- `docs/specs/SEC/SEC-01_Remediacion_H2.md`, `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — SEC-01: aprobación humana.**

## Qué se agregó o cambió
- El humano aprobó SEC-01 tras revisar la implementación y sus verificaciones locales.
- Se registró la aprobación en el spec, el tablero de progreso y las decisiones técnicas.
- QA-01 H2 continúa NO APROBADO; esta aprobación no habilita H3/H4 ni WEB-01.

## Archivos afectados
- `docs/specs/SEC/SEC-01_Remediacion_H2.md`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — QA-01 H2: revalidación posterior a SEC-01.**

## Qué se agregó o cambió
- Se creó un reporte de seguimiento separado; el reporte inicial se conserva sin cambios.
- Revalidación ejecutada en `step/SEC-01` con desviación autorizada por el humano, porque el cambio a `step/QA-01` habría sobrescrito modificaciones locales. Git abortó el cambio de rama sin tocar el worktree.
- Se registró resultado NO APROBADO: 10/18 criterios con evidencia satisfactoria; siguen pendientes secretos, producción, CSV, distribución y validación manual en dispositivo.
- No se modificó código de producción ni se leyó el `.env`.

## Verificaciones referenciadas
- API: typecheck, lint, lint:arch, 28 suites/261 pruebas API + 3 suites/19 del núcleo, build; todo verde.
- Móvil: typecheck, lint y 68 suites/341 pruebas; todo verde.
- Se ejecutaron las pruebas del importador CSV para 300 filas y errores por línea: 2 pruebas pasan.
- `pnpm audit --prod --audit-level high`: exit 0; 10 moderadas, 0 altas/críticas.
- `git diff --check`: sin errores de whitespace.

## Archivos afectados
- `qa/reportes/QA-01_H2_2026-12-07_revalidacion_SEC-01.md`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — WEB-01: excepción humana y alcance parcial inicial.**

## Qué se agregó o cambió
- El humano autorizó comenzar WEB-01 antes de QA-01 H4/BACK-11, sin marcar esos prerrequisitos como completados.
- Se limitó el primer tramo al resumen, cuentas, POIs e itinerarios con datos existentes. Los reportes se difieren hasta DB-07/BACK-11 para no inventar esquema ni reglas de sanción.
- Se autorizó crear `step/WEB-01` desde el HEAD actual de `step/SEC-01` para no perder el worktree con cambios preexistentes; la desviación queda documentada.

## Archivos afectados
- `docs/specs/WEB/WEB-01_Panel_Administrativo.md`
- `docs/DECISIONES.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-07 — WEB-01: API administrativa y primer tramo de la SPA.**

## Qué se agregó o cambió
- API: listados administrativos paginados para cuentas, POIs e itinerarios activos, protegidos por rol `admin`; `PATCH /admin/pois/:id` admite activar/ocultar un POI individual. SQL permanece en los repositories; los DTOs de cuentas no exponen hashes.
- Pruebas API e2e para permisos, filtros/listados y transición de visibilidad de POIs e itinerarios no eliminados.
- `apps/admin`: SPA React/Vite independiente con login API, tokens solo en memoria, refresh concurrente único, cierre de sesión, guardia de rol admin, métricas con polling visible de 10 s, páginas paginadas y filtros de cuentas/POIs, lista de itinerarios de solo lectura y confirmación de acción individual sobre POIs.
- Reportes identificados explícitamente como diferidos; no se añadieron modelo, endpoints ni reglas de sanción.
- Contrato REST documentado; CORS de ejemplo/CI incluye `http://localhost:5173`; el job `admin` de CI ejecuta typecheck, lint, pruebas y build.
- Verificaciones locales: API typecheck/lint/lint:arch/build y e2e admin (1 suite, 4 pruebas); web typecheck/lint/test (3 pruebas)/build. Tras habilitar CORS en el `.env` local (solo se cambió la lista de orígenes, sin tocar secretos) y configurar la URL de API del panel, el frontend y el health responden 200, el preflight CORS acepta Vite y las rutas admin sin token responden 401.
- Por autorización humana posterior, quedaron ejecutándose API en `localhost:3000` y panel web en `127.0.0.1:5173`. El login local con las credenciales de seed existentes devolvió cuenta con rol admin y el logout revocó la sesión (204); la contraseña no se imprimió, registró ni cambió.

## Motivo
- Ejecutar únicamente el primer tramo parcial autorizado de WEB-01, sin declarar aprobados QA-01 H4, BACK-11 ni el paso WEB-01 completo.
- El lockfile fue actualizado junto con el workspace nuevo para conservar instalación reproducible; esta excepción ya está registrada en `docs/DECISIONES.md`.

## Archivos afectados
- `apps/admin/**`
- `apps/api/src/modules/auth/**`, `apps/api/src/modules/catalogo/**`, `apps/api/src/modules/rutas/**`
- `apps/api/test/admin-panel.e2e-spec.ts`
- `apps/api/.env.example`, `.github/workflows/ci.yml`, `pnpm-lock.yaml`
- `docs/specs/CONTRATO_API_REST.md`, `docs/PROGRESO.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-09 — Ola 1 (`step/OLA-1`).**

## Qué se agregó o cambió
- Migraciones nuevas: `1796875048544-DestinosContactoYHonestidad.ts` y `1796875048545-HorariosYMedia.ts` (no se editó ninguna aplicada).
- `municipio.clave_inegi`/`estado`, tabla `destino`, `poi.destino_id`/`es_ejemplo`/contacto/ruteo, `poi_horario`, `poi_horario_excepcion` y `media`.
- Contratos: `PoiResumen.esEjemplo`/`destinoId`, `PoiDetalle.contactoOrigen`, `PoiAdmin.esEjemplo`/`destinoId`.
- API de catálogo con contacto por columnas/JSON/negocio, filtros admin `esEjemplo`/`destinoId` y trigger de destino.
- Móvil: esquema WatermelonDB v3 (aditivo), badge «Datos de ejemplo», origen del contacto y campos en sync.
- Seeds separados en `seed:perfiles`, `seed:catalogos`, `seed:dev` (sin POIs) y `seed:demo`; `seeds/data/destinos.csv`.
- Importador CSV flexible (`municipio_clave`, `destino_slug` o `clave_inegi`).
- Pruebas y documentación actualizadas.

## Motivo
- Ejecutar la Ola 1 completa sin adelantar Olas 2–4 y sin borrar el piloto cargado.

## Archivos adicionales justificados (fuera del listado literal del bloque)
- `apps/api/test/admin-panel.e2e-spec.ts`: el criterio «admin filtra por esEjemplo» exige probar el endpoint; se añadieron aserciones sin cambiar su alcance.
- `apps/api/test/seeds-f1.e2e-spec.ts`: el cambio de `seed:dev` obliga a probar `seed:dev` y `seed:demo` por separado.
- `apps/api/test/anfitriones.e2e-spec.ts`: prueba del encabezado alterno del importador.
- `apps/api/src/cli/import-pois.command.ts`: lectura de `destinos.csv` para resolver `destino_slug`/`clave_inegi`.
- `apps/mobile/src/features/itinerarios/services/__tests__/flujo-fase1.test.ts` y `apps/mobile/src/features/mapa/services/__tests__/cercania.test.ts`: actualización de fixtures por los campos nuevos del contrato.
- `apps/mobile/test/esquema-local.test.ts` y `apps/mobile/test/helpers/*`: pruebas del esquema v3 y de los campos nuevos.

---

## Fecha y Paso/Spec
**2026-12-09 - Ola 2 / OLA-2-B1 (prestador y contacto heredado).**

## Qué se agregó o cambió
- Migración nueva `1796878184507-PrestadorContacto.ts` (no se editó ninguna aplicada): tabla `prestador` con `usuario_id`, `tipo`, contacto, `idiomas[]`, `verificado`, `estado` y timestamps; `negocio.prestador_id` nullable con `ON DELETE SET NULL`; backfill explícito a `NULL`; trigger propio para `actualizado_en`.
- `apps/api/src/modules/anfitriones`: entidad `Prestador`, `PrestadorRepository` (SQL parametrizado), `PrestadoresService` (alta, lectura y actualización; valida la cuenta vinculada y otorga `anfitrion` si falta), función pura `resolverContactoHeredado` y exports en `index.ts`. No se agregaron controladores ni rutas HTTP: los endpoints de prestador pertenecen a B5.
- `Negocio`/`NegocioRepository` aceptan `prestador_id`/`prestadorId` de forma interna; los DTO y contratos existentes de A-01/E-21 no cambian.
- Pruebas e2e en `apps/api/test/anfitriones.e2e-spec.ts`: prestador sin negocio, negocio vinculado a prestador, POI sin teléfono que hereda el contacto del negocio, precedencia pura `ficha -> negocio -> prestador` y ciclo `down -> up` de la migración.

## Motivo
- Ejecutar solo OLA-2-B1 sin adelantar `ficha` (B2), endpoints (B5), Ola 3 ni Ola 4. La API de catálogo conserva su forma y el tramo `negocio -> poi` sigue funcionando.

## Estado de las bases
- `trekko_dev`: migración aplicada **solo hacia adelante**. No se ejecutó `down` ni se tocaron datos del piloto. Conteos antes y después: 6 perfiles, 5 municipios, 5 destinos, 6 categorías, 10 POIs, 2 rutas, 70 `poi_horario`, 29 `media`; `prestador = 0` y `negocio = 0` (no hay negocios que asignar).
- `trekko_test`: ciclo `up -> down -> up` limpio verificado por CLI y por la suite e2e; queda con la migración aplicada.

## Archivos afectados
- `apps/api/src/database/migrations/1796878184507-PrestadorContacto.ts` (nuevo)
- `apps/api/src/modules/anfitriones/entities/prestador.entity.ts` (nuevo)
- `apps/api/src/modules/anfitriones/entities/negocio.entity.ts`
- `apps/api/src/modules/anfitriones/repositories/prestador.repository.ts` (nuevo)
- `apps/api/src/modules/anfitriones/repositories/negocio.repository.ts`
- `apps/api/src/modules/anfitriones/services/prestadores.service.ts` (nuevo)
- `apps/api/src/modules/anfitriones/services/contacto-heredado.ts` (nuevo)
- `apps/api/src/modules/anfitriones/anfitriones.module.ts`, `apps/api/src/modules/anfitriones/index.ts`
- `apps/api/test/anfitriones.e2e-spec.ts`
- `docs/DECISIONES.md`, `MODIFICACIONES.md`


---

## Fecha y Paso/Spec
**2026-12-09 - Ola 2 / OLA-2-B2 (`ficha` + `lugar`).**

## Qué se agregó o cambió
- Migración nueva `1796880177477-FichaYLugar.ts` (no se editó ninguna aplicada), con enfoque **aditivo**: no renombra `poi` ni repunta FKs existentes.
  - `ficha` (supertipo): `id`, `tipo` (`lugar`/`evento`/`actividad`/`servicio`), `slug` único nullable, nombre/descripciones, `categoria_id`/`destino_id` nullable, precios y `unidad_precio`, `costo_estimado` generado, duración min/max, `puntuacion_base`, contacto (teléfono/WhatsApp/sitio/Instagram), calificación/ponderada/`num_resenas`, `estado`, `es_ejemplo`, `eliminado_en`, timestamps y `ficha_id_tipo_uk`.
  - Backfill: una `ficha` `tipo = 'lugar'` por cada `poi` con el **mismo UUID**; mapea nombre, descripción, categoría, destino, `precio_min = precio_max = costo_promedio`, duración mínima, contacto de Ola 1 + `instagram` del JSON, calificación/puntuación/reseñas, `estado` según `activo`, `es_ejemplo` y timestamps.
  - `poi`: `ficha_id` (`UNIQUE`, FK `ON DELETE CASCADE`, backfill `= id`, luego `NOT NULL`), `lugar_padre_id` (FK a `poi`, `ON DELETE SET NULL`, CHECK contra auto-referencia), dirección estructurada nullable (`calle`, `num_exterior`, `num_interior`, `colonia`, `zona`, `localidad`, `codigo_postal`, `referencias`; backfill NULL), `horario_confirmado` y `horario_nota`. Se conserva `direccion`.
  - `media`: FK `ficha_id` sobre la columna de Ola 1 + backfill `ficha_id = poi_id`; se conserva `poi_id` y el CHECK de origen.
  - `ruta_poi` e `itinerario_parada`: `ficha_id` nullable con backfill; se conservan `poi_id` y el nombre `ruta_poi`.
  - Vista `v_poi_api`: forma antigua de `poi`, de solo lectura y temporal (se retira en B5/Ola 4).
  - Triggers `trg_poi_ficha_upsert` (BEFORE INSERT/UPDATE OF columnas mapeadas) y `trg_poi_ficha_delete` (AFTER DELETE) con la función `sincronizar_ficha_desde_lugar()`, más `set_ficha_actualizado_en()`/ `trg_ficha_updated`.
- Pruebas e2e: `apps/api/test/db-esquema-f1.e2e-spec.ts` (integridad, backfill, vista, trigger y `down → up` determinista con la clase de migración) y `apps/api/test/catalogo.e2e-spec.ts` (alta/edición legacy → ficha y vista).
- No se tocaron repositorios, DTOs, contratos, seeds ni el resto de las suites.

## Motivo
- Ejecutar solo OLA-2-B2 sin romper la API actual. El rename/repoint destructivo de la guía §5 queda para B5/Ola 4, cuando el API nuevo esté listo.

## Estado de las bases
- `trekko_dev`: **no se migró**. Sigue con 6 perfiles, 5 destinos, 6 categorías, 10 POIs y 2 rutas; `ficha` no existe ahí.
- `trekko_test`: migración aplicada; `up → down → up` reproducido con la clase de migración y por el ciclo completo de `db-base`.

## Archivos afectados
- `apps/api/src/database/migrations/1796880177477-FichaYLugar.ts` (nuevo)
- `apps/api/test/db-esquema-f1.e2e-spec.ts`
- `apps/api/test/catalogo.e2e-spec.ts`
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

---

## Fecha y Paso/Spec
**2026-12-09 - Ola 2 / OLA-2-B3 (servicio, actividad, tarifa y jerarquía).**

## Qué se agregó o cambió
- Migración nueva `1796881300000-ServiciosActividadesTarifas.ts` (no se editó ninguna aplicada; la anterior es `1796880177477-FichaYLugar`):
  - `servicio`: `ficha_id` PK/FK a `ficha` (`ON DELETE CASCADE`), `prestador_id` (`ON DELETE RESTRICT`), `lugar_id` (`ON DELETE SET NULL`), `punto_encuentro` (`Point,4326`), `area_cobertura` (`MultiPolygon,4326`), `nombre`, `clase` (`guia`/`tour`/`taller`/`renta`/`transporte`/`fotografia`), `modalidad` (`en_sitio`/`punto_encuentro`/`a_domicilio`/`zona`), duración min/max, `precio`, `unidad_precio`, `capacidad`, `idiomas[]`, `incluye[]`, `requiere_reserva`, `horario`, `temporada`, `estado`, `es_ejemplo` y timestamps con trigger propio. CHECK de ubicación (lugar, punto o área), área solo para modalidades móviles, duración coherente y renta en sitio.
  - `actividad`: `ficha_id` PK/FK, `lugar_id`, `servicio_id`, `nombre`, `modo` (`autoguiada`/`con_prestador`), `sendero` (`LineString,4326`), `dificultad`, duración min/max, `temporada`, `requiere_equipo`, `edad_min`, `costo`, `es_recomendacion`, `estado` y timestamps con trigger propio.
  - `tarifa`: `id`, `ficha_id`, `nombre`, `tipo_persona` (`adulto`/`nino`/`estudiante`/`inapam`/`general`), `precio`, `moneda` (`MXN`), `unidad` (`persona`/`vehiculo`/`grupo`), `condiciones`, vigencia y `es_base`; índice único parcial `uq_tarifa_base_ficha` (una base por ficha).
  - `servicio` y `actividad` refuerzan `ficha.tipo` con FK compuesta `(ficha_id, tipo)` contra `ficha (id, tipo)`.
  - Jerarquía de lugares: función `validar_ciclo_lugar_padre()` y trigger `trg_poi_lugar_padre_ciclo` (`BEFORE INSERT OR UPDATE OF lugar_padre_id ON poi`) que rechaza ciclos profundos y la auto-referencia.
- Pruebas e2e en `apps/api/test/catalogo.e2e-spec.ts` (bloque OLA-2-B3): guía con punto de encuentro, servicio sin ubicación, renta en sitio, tarifas con base única, jerarquía con hijo/nieto y ciclos, convivencia de tipos y borrado en cascada. Limpieza por prefijo, borrando fichas de subtipo antes que los POIs.
- No se tocaron seeds, contratos, repositorios, DTOs, móvil, admin ni el resto de las suites. `trekko_dev` no se migró.

## Motivo
- Ejecutar solo OLA-2-B3 (esquema + pruebas) sin adelantar la API de B5 ni romper las lecturas actuales de `poi`.

## Estado de las bases
- `trekko_dev`: **no se migró** (`db:migrate` no se ejecutó). Sigue con 6 perfiles, 5 destinos, 6 categorías, 10 POIs y 2 rutas; `ficha` no existe ahí.
- `trekko_test`: migración aplicada y probada; `up → down → up` la ejercitan `db-base.e2e-spec.ts` y el ciclo de `db-esquema-f1.e2e-spec.ts`.

## Archivos afectados
- `apps/api/src/database/migrations/1796881300000-ServiciosActividadesTarifas.ts` (nuevo)
- `apps/api/test/catalogo.e2e-spec.ts`
- `docs/DECISIONES.md`, `MODIFICACIONES.md`
## Archivos adicionales justificados (fuera del listado literal del bloque)
- `apps/api/test/anfitriones.e2e-spec.ts` y `apps/api/test/db-esquema-f1.e2e-spec.ts`: sus pruebas de reversibilidad invocan directamente el `down` de B1/B2 de forma aislada. Las FKs nuevas de B3 (`servicio.prestador_id`, subtipos → `ficha`) y el trigger de ciclos sobre `poi.lugar_padre_id` hacen que ese `down` falle si B3 sigue aplicada. Se añadió **solo** la reversión de B3 antes de la prueba y su reaplicación después; ninguna aserción cambió. Sin este ajuste las dos suites quedaban en rojo aunque el `down` real de TypeORM (que revierte B3 primero) sí es correcto.
---

## Fecha y Paso/Spec
**2026-12-10 - Ola 2 / OLA-2-B4 (reputación, aportes y autoría de rutas).**

## Qué se agregó o cambió
- Migración nueva `1796882000000-ReputacionYAportes.ts` (no se editó ninguna aplicada; la anterior es `1796881300000-ServiciosActividadesTarifas`):
  - `criterio` (`id smallserial`, `slug` único, `nombre`, `activo`) sembrada con `precio`, `servicio`, `accesibilidad` y `facilidad_llegada` (D-08); `categoria_criterio` (PK `(categoria_id, criterio_id)`, `orden`) queda vacía hasta que las categorías sean jerárquicas.
  - `check_in`: `id`, `usuario_id`, `ficha_id`, `ubicacion geometry(Point,4326)` nullable, `precision_m smallint`, `distancia_m integer`, `metodo text`, `op_id uuid UNIQUE`, `fecha timestamptz DEFAULT now()`, `sincronizado boolean`, `duracion_min smallint`; índices por usuario/fecha y ficha.
  - `resena`: `id`, `usuario_id`, `ficha_id`, `check_in_id` UNIQUE (`ON DELETE CASCADE`), `calificacion` 1–5, `texto`, `origen` (`verificada`/`semilla`), `oculta`, `creado_en`, CHECK `origen='semilla' OR check_in_id IS NOT NULL`; `resena_criterio` (PK, valor 1–5) y `ficha_criterio_resumen` (promedio, n).
  - `favorito` con PK `(usuario_id, ficha_id)` e índice por ficha.
  - `duracion_observada` con PK `(ficha_id, fuente)`, CHECK de fuentes y p90 ≥ p50.
  - `aporte`: `id`, `ficha_id`, `usuario_id`, `tipo text`, `texto`, `duracion_min`, `fotos text[]`, `estado` (`pendiente`/`aprobado`/`rechazado`, default `pendiente`), `creado_en`; índices por ficha, usuario y estado.
  - `ruta`: `ruta_origen_id` (FK a `ruta`, `ON DELETE SET NULL`), `version integer DEFAULT 1` (CHECK ≥ 1), `es_derivada boolean DEFAULT false`, `atribucion text`, CHECK `es_derivada = false OR ruta_origen_id IS NOT NULL`; backfill explícito de las rutas existentes.
  - Función `recalcular_calificacion(p_ficha_id uuid, p_c numeric DEFAULT NULL)`: `(v·R + 10·C) / (v + 10)` con redondeo a 2 decimales; `R`/`v` excluyen ocultas y semilla; `C` = promedio global de calificaciones visibles o 4.0. Única vía de `calificacion_ponderada`.
  - Función `recalcular_duracion_observada(p_ficha_id uuid)` (p50/p90/n por fuente `aporte` y `check_in`), función de trigger compartida y triggers `trg_aporte_duracion` / `trg_check_in_duracion` (`AFTER INSERT OR UPDATE OR DELETE`).
- Autoría de rutas en `modules/rutas`: `RutaRepository.derivar` (transacción: copia la ruta y sus paradas, sin tocar la original) y `RutasService.derivar` (visibilidad, atribución y `version_origen + 1`). Tipo `RutaDerivada` exportado por `modules/rutas/index.ts`. Sin endpoint (B5).
- `modules/gamificacion`: función pura `puntuacionVisible` (Tabla 43), `redondear2`, `index.ts` y prueba unitaria; sin endpoints ni registro en `AppModule`.
- Prueba nueva `apps/api/test/reputacion.e2e-spec.ts` (8 casos): origen de reseña (sin check-in, semilla, origen inválido), idempotencia de `op_id`, fórmula 4.17/4.40/3.54 con C = 4.0, favorito duplicado, duración observada (n/p50 al insertar, actualizar, rechazar y borrar aportes, más la fuente `check_in`) y derivación de ruta con atribución y estadísticas intactas.
- No se tocaron seeds, móvil, admin, contratos, `poi`, `media`, `ruta_poi` ni `itinerario_parada`.

## Motivo
- Ejecutar solo OLA-2-B4 (esquema, fórmula, duración observada y autoría) sin adelantar la API/móvil/admin de B5 ni la Ola 3.

## Estado de las bases
- `trekko_dev`: **no se migró** (`db:migrate` no se ejecutó). Sigue con 6 perfiles, 5 destinos, 6 categorías, 10 POIs y 2 rutas; `ficha` y las tablas de B4 **no existen** ahí. Sus migraciones aplicadas terminan en `PrestadorContacto`.
- `trekko_test`: migración aplicada y probada. El ciclo completo `up → down → up` lo ejercitan `db-base.e2e-spec.ts` y `db-esquema-f1.e2e-spec.ts`; las pruebas de reversibilidad aislada revierten B4 antes de B2/B1 y lo reaplican después.

## Archivos afectados
- `apps/api/src/database/migrations/1796882000000-ReputacionYAportes.ts` (nuevo)
- `apps/api/src/modules/rutas/repositories/ruta.repository.ts`
- `apps/api/src/modules/rutas/services/rutas.service.ts`
- `apps/api/src/modules/rutas/index.ts`
- `apps/api/src/modules/gamificacion/index.ts` (nuevo)
- `apps/api/src/modules/gamificacion/services/calculador-reputacion.ts` (nuevo)
- `apps/api/src/modules/gamificacion/services/__tests__/calculador-reputacion.spec.ts` (nuevo)
- `apps/api/test/reputacion.e2e-spec.ts` (nuevo)
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Archivos adicionales justificados (fuera del listado literal del bloque)
- `apps/api/test/db-esquema-f1.e2e-spec.ts`: su prueba de reversibilidad invoca el `down` de B2 de forma aislada. `check_in`, `resena`, `favorito`, `aporte`, `duracion_observada` y `criterio` dependen de `ficha`, así que ese `down` falla si B4 sigue aplicada. Se añadió **solo** `ReputacionYAportes.down` antes de B3/B2 y `ReputacionYAportes.up` después; ninguna aserción cambió.
- `apps/api/test/anfitriones.e2e-spec.ts`: mismo patrón autorizado alrededor del `down` aislado de B1, para mantener ambas suites con el mismo encadenamiento de migraciones. Ninguna aserción cambió.

---

## Fecha y Paso/Spec
**2026-12-10 - Ola 2 / OLA-2-B5 (parte API/contratos: prestador, servicios, tarifas, reseñas y soporte admin).**

## Qué se agregó o cambió
- Contratos nuevos en `packages/contracts/src/tipos/`: `prestadores.ts`, `servicios.ts` y `reputacion.ts`; `rutas.ts` gana `DerivarRutaPeticion`/`RutaDerivada`. Todo se exporta desde `packages/contracts/src/index.ts`.
- `anfitriones` gana:
  - Controladores `PrestadoresController`, `NegociosOla2Controller`, `ServiciosOla2Controller`, `ActividadesOla2Controller`, `TarifasOla2Controller`, `MediaOla2Controller`, `FichasOla2Controller` y `AdminOla2Controller`.
  - Servicios `PrestadoresService` (alta/mío/admin), `NegociosService.crearPropio`, `LugaresService`, `ServiciosService`, `ActividadesService`, `TarifasService`, `MediaService`, `FichasService` y helpers puros de presentación/contacto.
  - Repositorios `FichaRepository`, `LugarRepository`, `ServicioRepository`, `ActividadRepository`, `TarifaRepository` y `MediaRepository` (todo el SQL nuevo vive en `repositories/`).
  - `NegocioRepository` acepta `prestadorId`; `PrestadorRepository` lista para el panel; `AnfitrionesModule` registra los nuevos providers/controllers y exporta `FichasService`.
- `gamificacion` gana el módulo Nest (`GamificacionModule`) con check-in, reseñas, aportes, favoritos, duración y moderación admin; repositorios con SQL parametrizado y DTOs Swagger. Se registra en `AppModule` (único cambio autorizado ahí).
- `auth` gana `TokenService.verificarAccess` y `AuthService.identificarOpcional` para el Bearer opcional de los endpoints públicos que amplían lo visible al dueño/admin.
- `rutas` expone `POST /rutas/:id/derivar` (E-53) reutilizando `RutasService.derivar` y un DTO de título opcional.
- Prueba nueva `apps/api/test/ola2-api.e2e-spec.ts` (19 casos) con prefijo `[E2E-OLA2-<runId>]` y limpieza en `afterAll`.
- Documentación: `docs/sistema/04_API_REST.md` (estados E-31/E-47…E-57, reglas, payloads y endpoints de soporte) y `docs/DECISIONES.md` (OLA2B5-01…17).

## Motivo
- Ejecutar solo la parte API/contratos de OLA-2-B5, sin tocar móvil ni admin y sin adelantar Ola 3/4.

## Estado de las bases
- `trekko_dev`: **no se migró** ni se ejecutó `seed:dev`/`seed:demo`. Sigue con 6 perfiles, 5 destinos, 6 categorías, 10 POIs y 2 rutas; no tiene `prestador` ni tablas de Ola 2 (sus migraciones aplicadas terminan en `PrestadorContacto`).
- `trekko_test`: las suites e2e aplican/usan el esquema de B1–B4 ya migrado. `ola2-api.e2e-spec.ts` crea y elimina sus propios datos.

## Archivos afectados
- `apps/api/src/app.module.ts` (solo registro de `GamificacionModule`)
- `apps/api/src/modules/anfitriones/**` (controladores, DTOs, servicios y repositorios nuevos; módulo e índice)
- `apps/api/src/modules/gamificacion/**` (módulo, controladores, DTOs, servicios y repositorios nuevos; índice)
- `apps/api/src/modules/rutas/controllers/rutas.controller.ts` y `dto/derivar-ruta.dto.ts`
- `apps/api/src/modules/auth/services/auth.service.ts` y `token.service.ts`
- `apps/api/test/ola2-api.e2e-spec.ts` (nuevo)
- `packages/contracts/src/index.ts`, `tipos/rutas.ts`, `tipos/prestadores.ts`, `tipos/servicios.ts`, `tipos/reputacion.ts`
- `docs/sistema/04_API_REST.md`, `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Archivos adicionales justificados (fuera del listado literal del bloque)
- `apps/api/src/modules/auth/services/{auth,token}.service.ts`: B5 necesita identificar opcionalmente al usuario en endpoints `@Publico()`; se centraliza en `AuthService` para no duplicar la verificación del JWT en cada módulo (OLA2B5-01).
- `packages/contracts/src/tipos/rutas.ts`: el contrato de E-53 no existía y el móvil/admin lo consumirán después; es aditivo.

---

## Fecha y Paso/Spec
**2026-12-10 - Ola 2 / OLA-2-B5 (parte móvil A: panel del prestador).**

## Qué se agregó o cambió
- Nueva feature `apps/mobile/src/features/prestador/` con:
  - `types.ts` (rutas tipadas, constantes de valores técnicos, testID, estados y tipos de formulario).
  - `services/`: `prestador.service.ts`, `negocio.service.ts`, `servicios.service.ts`, `actividades.service.ts`, `tarifas.service.ts`, `fotos.service.ts`, `errores-prestador.ts`, `rutas-api.ts`, `formulario.ts`, `horario-editor.ts`, `lugar-form.ts`, `servicio-form.ts`, `actividad-form.ts` y `tarifa-form.ts`.
  - `hooks/`: `usePrestador`, `useNegocio`, `useLugar`, `useServicios`, `useServicio`, `useActividades`, `useActividad`, `useTarifas`, `useFotos`, `useFichasPropias` y `useOpcionesCatalogo`.
  - `components/`: `FilaEnlace`, `SelectorOpciones`, `CampoContacto`, `CamposDireccion`, `EditorHorario`, `BotonUbicacion`, `TarjetaSuscripcion`, `SelectorFicha`, `FormularioPrestador`, `FormularioNegocio`, `FormularioLugar`, `FormularioServicio`, `FormularioActividad`, `FormularioTarifa`, `FormularioFoto` y `etiquetas.ts`.
- Pantallas nuevas en `apps/mobile/app/prestador/`: panel, registro, edición, negocio, suscripción, lugares (`nuevo` y `[id]`), servicios (`lista`, `nuevo` y `[id]`), actividades (`lista`, `nuevo` y `[id]`), tarifas (selector y `[fichaId]`) y fotos (selector y `[fichaId]`).
- `apps/mobile/app/(tabs)/perfil.tsx`: fila «Soy prestador» que abre `/prestador/index`.
- `apps/mobile/src/core/i18n/es.ts`: sección `prestador` completa (panel, formularios, tarifas, fotos, suscripción y errores).
- `apps/mobile/app.config.ts`: `platforms: ['android', 'ios']` para que `expo export` no intente web (no hay `react-native-web`).
- Pruebas nuevas: 6 suites de servicios/reglas y 4 de pantallas (`panel`, `negocio`, `tarifas` y entrada desde Cuenta). 78 suites / 379 pruebas en total.

## Motivo
- Ejecutar la parte móvil A de OLA-2-B5 (panel del prestador, negocio/lugares, servicios, actividades, tarifas y fotos) usando solo los endpoints y contratos ya existentes.

## Estado de las bases y nativos
- No se tocó `trekko_dev`, no se ejecutaron migraciones ni seeds y no se modificó API, admin ni contratos.
- No se agregaron permisos nativos: la ubicación reutiliza `expo-location` en primer plano (FRONT-05). No hay migración WatermelonDB.
- El panel es online-only; la sincronización offline de estas entidades queda pendiente (ver `docs/DECISIONES.md`, OLA2B5-M01).

## Archivos afectados
- `apps/mobile/app/(tabs)/perfil.tsx`
- `apps/mobile/app.config.ts`
- `apps/mobile/app/prestador/**` (25 pantallas/archivos de ruta)
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/prestador/**` (tipos, servicios, hooks, componentes y pruebas)
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Verificación
- `corepack pnpm --filter mobile typecheck`: verde.
- `corepack pnpm --filter mobile lint`: verde (0 errores, 0 avisos).
- `corepack pnpm --filter mobile test`: 78 suites / 379 pruebas verdes (incluye `lint-fronteras`).
- `corepack pnpm --filter mobile exec expo export`: verde (bundles Android e iOS).

## Pendientes
- Validar el flujo completo en device con un development build (no hay build nativo en esta máquina, F0101-19).
- Subida real de fotos (el API solo guarda URL) y borrado de media.
- Offline de prestador/negocio/servicios/actividades/tarifas.
- Selector multi-negocio y edición de `categoriaSlug` del negocio (el PATCH propio solo acepta nombre y contacto).
- Editor de área de cobertura GeoJSON para modalidades `zona`/`a_domicilio`.

## 2026-12-10 - OLA-2-B5 móvil B: explorador de fichas, reseñas y rutas derivadas

## Qué se agregó o cambió
- Nuevas rutas `app/ficha/[id]/index.tsx` (detalle de servicio/actividad/lugar/evento) y `app/ficha/[id]/experiencia.tsx` (check-in, reseña y aporte).
- Nuevo perfil público `app/prestador-publico/[id].tsx` con verificación, idiomas, contacto y servicios.
- `app/poi/[id].tsx`: lista de servicios/actividades del lugar, reseñas con marca «Ejemplo», corazón de favoritos y CTA «Ya estuve aquí».
- `app/ruta/[id].tsx`: botón «Usar como base» (`POST /rutas/:id/derivar`) y banner de atribución de la copia.
- Nueva feature `src/features/fichas/**`: tipos, formato, servicios de lectura/reputación y hooks (`useFicha`, `useResenas`, `useOfertasLugar`, `useFavorito`, `useExperiencia`, `usePrestadorPublico`) + componentes (`ListaTarifas`, `ListaResenas`, `BotonFavorito`, `SelectorCalificacion`, `FilaOferta`).
- `src/features/catalogo/components/BotonesContacto.tsx` acepta los orígenes `ficha` y `prestador`.
- `src/features/itinerarios/services/rutas.service.ts` y `hooks/useRutas.ts`: derivación y lectura remota de una ruta propia no publicada.
- `src/core/i18n/es.ts`: cadenas nuevas de ficha, experiencia, prestador público y derivación.
- Ajuste mínimo en `src/features/prestador/types.ts` (`RUTAS_PRESTADOR.panel = '/prestador'`) por la regeneración de `typedRoutes` (decisión OLA2B5-M20).
- Pruebas nuevas: 3 suites de servicio (`fichas.service`, `experiencia.service`, `rutas.service` ampliada), 1 de hook (`useFavorito`) y 3 de pantalla (`ficha-detalle`, `experiencia`, `prestador-publico`) además de ampliar POI y detalle de ruta.

## Motivo
- Ejecutar la parte móvil B de OLA-2-B5 usando solo endpoints y contratos existentes: detalle de ficha, check-in, reseñas, aportes, favoritos, perfil público y «Usar como base».

## Estado de las bases y nativos
- No se tocó `trekko_dev`, no se ejecutaron migraciones ni seeds y no se modificaron API, admin, contratos ni la parte A del panel.
- No hay migración WatermelonDB ni caché nueva. El flujo de experiencia es online-only (sin `cola_sync`).
- No se pidieron permisos nativos nuevos.

## Archivos afectados
- `apps/mobile/app/ficha/**`, `apps/mobile/app/prestador-publico/**`
- `apps/mobile/app/poi/[id].tsx`, `apps/mobile/app/ruta/[id].tsx`
- `apps/mobile/src/features/fichas/**`
- `apps/mobile/src/features/catalogo/components/BotonesContacto.tsx`
- `apps/mobile/src/features/itinerarios/{services, hooks, types, __tests__}`
- `apps/mobile/src/features/catalogo/__tests__/ficha.test.tsx`
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/src/features/prestador/types.ts` (una constante de ruta)
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Verificación
- `corepack pnpm --filter mobile lint`: verde (0 errores).
- `corepack pnpm --filter mobile typecheck`: verde, incluida la regeneración de `typedRoutes`.
- `corepack pnpm --filter mobile test`: 84 suites / 415 pruebas verdes.
- `corepack pnpm --filter mobile exec expo export`: verde (bundles Android e iOS).

## Pendientes
- Offline de check-in, reseñas y aportes (encolarlos en `cola_sync` requiere handler y decisión de Ola 3/4).
- Validar en device con development build: flujo completo, a11y y cámara/fotos (las fotos del aporte quedan fuera).
- Fotos de aporte: la UI no las envía en esta ola (solo texto y duración).

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-2-B5 (parte Admin) / panel administrativo de prestadores, ofertas y moderación.**

## Qué se agregó o cambió
- Nuevas secciones del panel: **Prestadores**, **Ofertas** y **Aportes** en `apps/admin/src/App.tsx` (navegación, títulos y montaje).
- Nuevos componentes en `apps/admin/src/components/`:
  - `prestadores.tsx`: lista paginada con búsqueda y filtros `verificado`/`estado`; acciones Verificar, Quitar verificación, Suspender y Reactivar con confirmación y reemplazo de la fila con la respuesta del `PATCH`.
  - `ofertas.tsx`: fichas con filtros `tipo`, `estado` y `esEjemplo`; búsqueda local a la página; panel de «Tarifas» (`GET /fichas/:id/tarifas`, marca `esBase`) y de «Reseñas» (`GET /fichas/:id/resenas`, marca `origen='semilla'` como «Ejemplo», oculta/muestra con `PATCH /admin/resenas/:id`).
  - `aportes.tsx`: cola de aportes con filtro por estado (abre en `pendiente`) y acciones Aprobar/Rechazar con `POST /admin/aportes/:id/moderar` y recarga.
  - `comunes.tsx`: `mensajeDe`, `fechaCorta`, `moneda`, `Status`, `MetricCard` y `PieDeTabla` compartidos.
- `apps/admin/src/api.ts`: alias `ClienteAdmin = ReturnType<typeof crearClienteAdmin>`.
- Resumen: contadores nuevos de prestadores, fichas y aportes pendientes (misma consulta de 10 s, `limit=1`) e insignia de aportes pendientes en la navegación.
- `apps/admin/src/styles.css`: estilos de panel de detalle, listas de reseñas, grupo de acciones y celdas de aportes.
- Pruebas nuevas en `apps/admin/src/App.secciones.test.tsx` (4) y ampliación de la prueba de métricas en `apps/admin/src/App.test.tsx`.
- Documentación: `docs/sistema/08_PANEL_ADMIN.md`, `docs/sistema/04_API_REST.md` y `docs/DECISIONES.md` (OLA2B5-A01…A07).

## Motivo
- Completar la parte Admin de OLA-2-B5 (panel §8 de la guía) usando solo endpoints y contratos existentes: verificar prestadores, ver ofertas/tarifas, moderar reseñas y aportes.

## Archivos afectados
- `apps/admin/src/App.tsx`, `api.ts`, `styles.css`, `App.test.tsx`
- `apps/admin/src/App.secciones.test.tsx` (nuevo)
- `apps/admin/src/components/{comunes,prestadores,ofertas,aportes}.tsx` (nuevos)
- `docs/sistema/08_PANEL_ADMIN.md`, `docs/sistema/04_API_REST.md`, `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Estado de las bases y nativos
- No se tocó la API, migraciones, seeds, móvil ni `trekko_dev`. No se agregaron dependencias.
- No se inventaron endpoints: `GET /admin/fichas` no acepta `q` ni `destinoId`; la búsqueda de Ofertas es local a la página (OLA2B5-A03).

## Verificación
- `corepack pnpm --filter admin lint`: verde.
- `corepack pnpm --filter admin typecheck`: verde.
- `corepack pnpm --filter admin test`: 3 archivos / 8 pruebas verdes.
- `corepack pnpm --filter admin build`: verde (Vite 8.4.1).

## Pendientes
- Listado administrativo de reseñas ocultas para poder mostrarlas después de recargar (hoy solo se conservan en la sesión del panel).
- Búsqueda de fichas por texto/destino en la API (`GET /admin/fichas`).
- Validación manual del panel en navegador real y a11y con lector de pantalla.

---

## Fecha y Paso/Spec
**2026-12-10 - OLA-3-B1 / infraestructura Valhalla y extracto OSM de Aguascalientes.**

## Qué se agregó o cambió
- `infra/docker/docker-compose.dev.yml`: servicio `valhalla` con la imagen fija `ghcr.io/valhalla/valhalla:3.9.3`, bind mount `../valhalla/data:/data`, **`ports: ["127.0.0.1:8002:8002"]` solo en loopback** (para el API del host), `expose 8002` en la red `trekko_interna_dev`, healthcheck `GET /status`, `restart: unless-stopped`, `mem_limit: 1g` y `cpus: 2.0`.
- `infra/docker/docker-compose.prod.yml`: mismo servicio en `trekko_interna`, **sin `ports`**, mount `:ro`, `read_only: true`, `tmpfs /tmp` y los mismos límites. El compose de producción se validó y el servicio se levantó aislado (`up -d --no-deps valhalla`) para probar el modo solo lectura; después se retiró el contenedor y la red de prueba.
- `infra/valhalla/` (nuevo):
  - `descargar-extracto.sh`: descarga Geofabrik México, verifica MD5, recorta con osmium al bbox oficial + 0.05° y escribe `extracto.json`.
  - `generar-tiles.sh`: genera `valhalla.json`, `valhalla_tiles/` y `valhalla_tiles.tar` con `valhalla_build_tiles`/`valhalla_build_extract`.
  - `verificar.sh`: `/status`, rutas auto/peatón/bici y matriz 2×2 desde un contenedor en la red interna.
  - `pruebas/*.json`: peticiones con coordenadas reales de `docs/datos/piloto/pois.csv`; `pruebas/resumen.py` resume las respuestas.
  - `extracto.json`: metadata verificable (fuente, fecha, bbox, MD5/SHA-256, conteos, licencia).
  - `.gitignore`: excluye `data/`, PBF, tar, sqlite y tiles.
- `infra/README.md`: nueva sección §10 (arranque, extracto, tiles, evidencia, red interna, límites de matriz y troubleshooting) y fila de `valhalla` en la tabla de componentes.
- `docs/DECISIONES.md`: decisiones OLA3B1-01…10.

## Motivo
- Habilitar la matriz de traslados reales de Ola 3 con auto, peatón y bicicleta sin exponer el motor y sin versionar datos de cientos de MB. El loopback de dev permite que el worker de B2 (API en el host) llame a Valhalla sin publicar el puerto a la LAN.

## Archivos afectados
- `infra/docker/docker-compose.dev.yml`
- `infra/docker/docker-compose.prod.yml`
- `infra/valhalla/**` (nuevo)
- `infra/README.md`
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Extracto y versiones
- Fuente: `https://download.geofabrik.de/north-america/mexico-latest.osm.pbf` (MD5 `04f507c8a67f81dc0ea738d2e0d8cd99`, verificado).
- Recorte: `--strategy simple --bbox -102.924177,21.572266,-101.785289,22.509590` (bbox INEGI + 0.05°).
- Extracto: 5 401 938 bytes; SHA-256 `3edaca87b0b8b471f793074525616e9f2c171d2659819d6a0a1dba2abce4a550`; datos OSM hasta `2026-12-07T21:44:40Z`; 548 547 nodos, 85 291 vías, 390 relaciones.
- `version_red = osm-2026-12-10`.
- Valhalla `3.9.3` (digest `sha256:cf618cca…7e9d`); tiles: 28 065 664 bytes en 31 archivos + tar de 28 078 080 bytes; construcción ~256–278 s con concurrencia 2 y ~190 MiB de RSS máximo.
- Licencia ODbL 1.0, atribución a OpenStreetMap.

## Verificación
- `docker compose -f infra/docker/docker-compose.dev.yml config --quiet`: OK.
- `docker compose -f infra/docker/docker-compose.prod.yml config --quiet`: OK.
- `docker compose … up -d valhalla` (dev) y `up -d --no-deps valhalla` (prod): `healthy`; `/status` responde `3.9.3`.
- `docker port trekko-valhalla-dev` → `127.0.0.1:8002`; `curl http://127.0.0.1:8002/status` → 200 desde el host. No hay binding `0.0.0.0`.
- Prod: `HostConfig.PortBindings = {}` (sin `ports`).
- Rutas Calvillo → Presa La Codorniz: auto 22.123 km/22.3 min; peatón 20.679 km/243.4 min; bici 21.929 km/74.5 min.
- Matriz auto 2×2 con distancias/tiempos > 0; matriz 10×10: las 90 celdas fuera de la diagonal devuelven tiempo > 0 (cobertura de los 10 POIs).
- Los scripts `descargar-extracto.sh` y `generar-tiles.sh` se ejecutaron completos desde Git Bash; el segundo reprodujo los tiles.

## Estado de las bases y nativos
- No se tocó `trekko_dev`: sigue con 10 POIs, 10 fichas y 2 rutas; no se ejecutaron migraciones, `seed:dev` ni `seed:demo`.
- No se agregaron dependencias ni se modificó API, móvil, admin ni `docs/sistema/`.
- El PBF y los tiles no entran a git (`infra/valhalla/data/` ignorado).

## Pendientes
- B2: usar la URL de Valhalla por configuración: `http://127.0.0.1:8002` en desarrollo (loopback) y `http://valhalla:8002` en prod/red interna.
- Aprovisionar los tiles en el VPS antes del despliegue; no viajan en la imagen.
- Al actualizar el extracto, subir `version_red` y recalcular traslados.
- No se construyeron las bases opcionales `admin.sqlite`/`tz_world.sqlite`; no son necesarias para `route`/`matrix`.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-3-B2 (`config_generador`, `traslado`, worker y trigger).**

## Qué se agregó o cambió
- **Migración** `apps/api/src/database/migrations/1796883000000-TrasladosYGenerador.ts`:
  - `config_generador (clave PK, valor numeric, descripcion, actualizado_en)` con trigger de actualización y las 8 filas de la spec: `tarifa_km_mxn=5.00`, `factor_duracion_ruteo=1.15`, `buffer_parada_min=10`, `hora_inicio_default_min=540`, `comida_ventana_ini_min=780`, `comida_ventana_fin_min=900`, `velocidad_estimada_kmh=40`, `factor_sinuosidad=1.35`.
  - `traslado` con FK `origen_id`/`destino_id → poi(ficha_id)` (`ON DELETE CASCADE`), PK `(origen_id, destino_id, perfil)`, CHECK de origen≠destino y de perfiles, `distancia_m`/`duracion_s`, `ruta geometry(LineString,4326)`, `polyline`, `proveedor`, `version_red`, `obsoleto`, `calculado_en`, índices de obsoletos y de trazos pendientes.
  - Vista `v_traslados_faltantes` (pares dirigidos × 3 perfiles sin fila vigente), documentada con el orden de magnitud (~269 100 pares con 300 POIs) y la paginación del worker.
  - Trigger `poi_geo_cambio` (`AFTER UPDATE OF ubicacion, punto_ruteo` con guarda `IS DISTINCT FROM`) que marca `obsoleto=true` en los traslados del lugar.
  - Funciones `traslado_costo(integer, text)` (auto km × tarifa; caminar/bici 0) y `traslado_estimado_min(uuid, uuid)` (haversine × 1.35 ÷ 40 km/h, `punto_ruteo` si existe).
  - `down` en orden inverso; no toca `poi` ni `ficha`.
- **Módulo** `apps/api/src/modules/traslados/**` (nuevo): tipos/perfiles y `costing`, repositorio SQL (cobertura, faltantes, puntos de ruteo, upsert idempotente, pares usados, guardar trazo, lectura puntual), cliente Valhalla (`sources_to_targets` y `route`, timeout, errores tipados), decodificador/codificador de polyline precisión 6 + WKT LineString, agrupador de lotes y `TrasladosService` (worker de matriz con reintento por origen y complemento con `/route`; worker de trazos solo para pares consecutivos usados), más `TrasladosModule`/`index.ts`.
- **CLI** `apps/api/src/cli/traslados.command.ts` y script `cli:traslados` en `apps/api/package.json`: `--perfil=auto|caminando|bicicleta|todos`, `--limite=N`, `--polylines`; imprime cobertura y errores y sale con código 1 si la cobertura queda incompleta.
- **Config** `VALHALLA_URL` (default `http://127.0.0.1:8002`) y `VALHALLA_VERSION_RED` (default `osm-2026-12-10`) en `env.schema.ts`, `configuration.ts` y `.env.example`.
- **Pruebas** `apps/api/test/traslados.e2e-spec.ts` (config, PK/CHECK, trigger, costo, respaldo, worker idempotente/reanudable, trazos usados, down/up) y unitarias en `src/modules/traslados/__tests__/` (polyline, cliente Valhalla con `fetch` simulado, agrupación y lógica del worker).
- **Ajuste de reversibilidad** en `test/anfitriones.e2e-spec.ts` y `test/db-esquema-f1.e2e-spec.ts`: se revierte la migración de Ola 3 antes del `down` aislado de B1/B2 y se reaplica después (registrado como OLA3B2-12). No se cambiaron aserciones.
- **Documentación**: decisiones OLA3B2-01…13 en `docs/DECISIONES.md`.

## Motivo
- Implementar el bloque B2 de la Ola 3: matriz real de traslados por perfil sin llamar a Valhalla en la petición, configuración editable del generador, invalidación por cambio geográfico y trazos solo para los pares usados.

## Archivos afectados
- `apps/api/src/database/migrations/1796883000000-TrasladosYGenerador.ts` (nuevo)
- `apps/api/src/modules/traslados/**` (nuevo)
- `apps/api/src/cli/traslados.command.ts` (nuevo) y `apps/api/package.json` (script)
- `apps/api/src/config/env.schema.ts`, `apps/api/src/config/configuration.ts`, `apps/api/.env.example`
- `apps/api/test/traslados.e2e-spec.ts` (nuevo)
- `apps/api/test/anfitriones.e2e-spec.ts`, `apps/api/test/db-esquema-f1.e2e-spec.ts` (solo reversibilidad)
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Verificación
- `typecheck`, `lint`, `lint:arch`, `build`: verdes.
- `pnpm --filter api test`: **37 suites / 355 pruebas** + núcleo **3 suites / 19 pruebas** (antes 32/326 + 3/19).
- `db-base` y `db-esquema-f1`: `up → down → up` limpio con la migración nueva incluida.
- Evidencia con Valhalla 3.9.3 real en `trekko_test` (10 POIs reales temporales de `docs/datos/piloto/pois.csv`): 90/90 pares por perfil (270/270, 100 %) tras el complemento con `/route` para 15 celdas de bicicleta que la matriz devolvió nulas. Reejecutar no escribió nada. Trazos: 2 pares usados de una ruta temporal, `LineString` 4326 de 639 y 1598 puntos (22.04 km y 117.21 km), 0 pendientes; segunda corrida 0/0. Los datos temporales de `trekko_test` se eliminaron al terminar.
- `trekko_dev` migrada forward con respaldo `%TEMP%\trekko_dev_pre_ola3.dump`: 270 traslados vigentes (90 por perfil, 0 obsoletos, 0 sin distancia). Usuarios 8, POIs 10, fichas 10, rutas 2 y media 29 intactos. Sin `seed:dev`/`seed:demo`.

## Estado de las bases
- `trekko_dev`: migración `TrasladosYGenerador1796883000000` aplicada (solo forward) y matriz completa para sus 10 POIs. No se revirtió nada.
- `trekko_test`: esquema actualizado; sin datos de evidencia (se borraron POIs, ruta, usuario, destino, municipio y categoría temporales).

## Pendientes
- B3: registrar `TrasladosModule` en `AppModule` (fuera del alcance de B2) y leer `traslado` desde el generador.
- Programar el worker (job/CLI) en el entorno que corresponda; hoy solo existe la CLI.
- Recalcular la matriz cuando cambie `VALHALLA_VERSION_RED` (el upsert lo hace al ejecutar la CLI).
- Los trazos de las rutas de `trekko_dev` no se calcularon en este bloque (solo la matriz); el generador de B3 puede lanzar `--polylines`.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-3-B3 (núcleo/API): generador con traslados reales y modo de transporte.**

## Qué se agregó o cambió
- **Contratos** (`packages/contracts`): `ModoTransporteItinerario` y `modoTransporte` opcional en `ParametrosItinerario`; `TrasladoParada` agrega `m`, `estimado` y `polyline` (conserva `km/min/costoMxn`); `ItinerarioPropuesta` agrega `distanciaTotalM`; `RutaParada` agrega `polyline`.
- **Núcleo** (`packages/itinerario-core`): `EntradaGenerador.obtenerTramo` puro; `ConfigItinerario` con `factorSinuosidad`, `factorDuracionRuteo`, `bufferParadaMin` y `factorRuta` legacy; costos/velocidades por modo; buffer por parada; `estimado` en el respaldo; `distanciaTotalM`. Fixture regenerado y pruebas nuevas (`ruteo-traslados.spec.ts`, `fixture-paridad.spec.ts`). `tsconfig` habilita `resolveJsonModule` para leer el fixture sin APIs de Node (regla de pureza).
- **API traslados (solo lectura)**: `TrasladoRepository.obtenerConfiguracion/listarMatriz/listarTramosDePares` y métodos equivalentes en `TrasladosService`; `TrasladosModule` sigue exportando solo el servicio (ahora también `claveTramo` y `FilaTramo`).
- **API rutas/itinerarios**: `GenerarItinerarioDto` acepta `modoTransporte`; `ItinerarioGenerator` lee `config_generador`, arma la matriz del perfil y la pasa al núcleo; `ItinerariosService` persiste las columnas nuevas y devuelve la polyline; `RutasService.obtener` adjunta el trazo por parada; `RutasModule` importa `TrasladosModule`.
- **Migración nueva** `1796890000000-ItinerariosRuteo.ts` (aditiva, con backfill y `down` simétrico).
- **Pruebas**: se amplió `test/rutas.e2e-spec.ts` (auto vs caminando, polyline guardada/leída, trazo en `GET /rutas/:id`, spy de Valhalla y p95 con 300 POIs + matriz).
- **Documentación**: `docs/sistema/04_API_REST.md`, `docs/DECISIONES.md` (OLA3B3-01…08).

## Motivo
Implementar el bloque OLA-3-B3 del alcance núcleo/API: el generador debe leer `traslado`, respetar el modo elegido, estimar solo cuando falte la fila y no llamar a Valhalla en la petición. El móvil queda para su propio bloque.

## Archivos afectados
- `packages/contracts/src/tipos/itinerarios.ts`, `packages/contracts/src/tipos/rutas.ts`
- `packages/itinerario-core/src/{config,generar-itinerario,index,tipos}.ts`, `tsconfig.json`, `__fixtures__/itinerario-servidor.json`, `__tests__/ruteo-traslados.spec.ts`, `__tests__/fixture-paridad.spec.ts`
- `apps/api/src/database/migrations/1796890000000-ItinerariosRuteo.ts`
- `apps/api/src/modules/traslados/{index,tipos}.ts`, `repositories/traslado.repository.ts`, `services/traslados.service.ts`
- `apps/api/src/modules/rutas/rutas.module.ts`, `dto/{generar-itinerario,guardar-itinerario,ruta}.dto.ts`, `entities/{itinerario,itinerario-parada}.entity.ts`, `repositories/itinerario.repository.ts`, `services/{itinerario-generator,itinerarios,rutas}.service.ts`
- `apps/api/test/rutas.e2e-spec.ts`
- `docs/sistema/04_API_REST.md`, `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Notas
- No se tocó el worker de traslados ni la migración de B2. No se ejecutó `seed:dev`.
- `trekko_dev` se migró forward con respaldo en `%TEMP%\trekko_dev_pre_ola3b3.dump`; conteos intactos (8 usuarios, 10 POIs, 10 fichas, 2 rutas, 29 media, 270 traslados).
- La prueba de paridad móvil (`apps/mobile/.../generador-local.test.ts`) queda para el subagente móvil: el fixture cambió de cifras por diseño.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-3-B3 (móvil): modo de transporte, tiempos/distancia, trazo y offline.**

## Qué se agregó o cambió
- **Formulario**: chips de `auto`/`caminando`/`bicicleta` (adiós a `auto/publico/a_pie`), `modoTransporte` en `ValoresFormulario` y en `POST /itinerarios/generar`; resumen y ayudas por modo.
- **Compatibilidad legacy**: `modoDeParametros` lee `medioTransporte` en itinerarios viejos (`a_pie → caminando`, `publico` se conserva como etiqueta heredada).
- **Resultado y detalle**: bloque de modo y `distanciaTotalM` (km con un decimal); cada parada muestra `m` (o `km` legacy), minutos, costo e insignia «Estimado» cuando `estimado=true`.
- **Trazos**: nuevo `TrazadoMapa` con `Polyline` de `react-native-maps`; usa la polyline real o la línea recta entre paradas. El detalle de itinerario resuelve coordenadas de la caché local sin red; el detalle de ruta pide `GET /rutas/:id` solo con conexión y cae a la copia local sin ella.
- **Polyline**: decodificador puro precisión 6 en `apps/mobile/src/features/itinerarios/services/polyline.ts` (vector real de Valhalla y vector manual).
- **Offline**: `generarLocal` pasa `modoTransporte` al núcleo (respaldo sin matriz, `estimado=true`, velocidades 4.5/15 km/h); `generarDesdeRuta` usa `factorSinuosidad ?? factorRuta ?? 1.35` y añade `distanciaTotalM`, `m` y `estimado`.
- **Pruebas**: formulario, resultado/detalle, línea recta de respaldo, polyline, itinerario offline con red caída, paridad con el fixture nuevo y copia de ruta con `m/estimado/distancia`.
- **Documentación**: decisiones OLA3B3-M01…M07 en `docs/DECISIONES.md`.

## Motivo
Cerrar la parte móvil de Ola 3: elegir modo de transporte, mostrar tiempos/distancia reales o estimados y dibujar el recorrido guardado sin red, sin migrar WatermelonDB ni agregar endpoints.

## Archivos afectados
- `apps/mobile/src/features/itinerarios/{types,formato,validacion}.ts`
- `apps/mobile/src/features/itinerarios/components/{FormularioItinerario,ResultadoItinerario,ParadaItem,TrazadoMapa}.tsx`
- `apps/mobile/src/features/itinerarios/services/{generador-local.service,itinerarios.service,rutas.service,polyline}.ts`
- `apps/mobile/src/features/itinerarios/hooks/{useRutas,useTrazadoItinerario}.ts`
- `apps/mobile/app/itinerario/[id].tsx`, `apps/mobile/app/ruta/[id].tsx`
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/test/configurar-pruebas.ts` (doble de `Polyline`)
- Pruebas en `apps/mobile/src/features/itinerarios/**/__tests__/**`
- `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Notas
- Sin migración WatermelonDB: los campos nuevos viven en `propuesta_json`; `VERSION_ESQUEMA` sigue en 3.
- No se tocó la API, migraciones, admin ni `trekko_dev`. No se ejecutó `seed:dev`.
- Pendiente de contrato: comparativa con ambos modos (ver OLA3B3-M06); pendiente de device: a11y, mapa real y APK nueva.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-4-B1 (Contratos y API finales).**

## Qué se agregó o cambió
- **Contratos**: nuevo `FichaResumen` y `TipoFichaPublica`; `PoiResumen`/`PoiDetalle` marcados `@deprecated` (se mantienen una versión). `Ruta` incorpora `rutaOrigenId`, `version`, `esDerivada` y `atribucion`; `aRuta` los puebla desde la fila.
- **Migración `ApiModeloFinal`**: funciones `horario_de_lugar`, `fotos_de_lugar` e `imagen_de_lugar`; trigger `trg_poi_horario_media_upsert` para mantener `poi_horario`/`poi_horario_excepcion`/`media` desde las columnas heredadas durante la transición; `sincronizar_ficha_desde_lugar()` completa el contacto desde `poi.contacto`. Todo con `down` real.
- **API**: `PoiRepository` y `LugarRepository` leen nombre/descripción/precio/duración/contacto de `ficha`, horario de `poi_horario` y fotos de `media`; el contacto ya no usa `poi.contacto` JSON. Filtros de costo, texto y orden usan `ficha`.
- **Errores**: `SERVICIO_SIN_UBICACION`, `TARIFA_BASE_DUPLICADA`, `RUTA_DERIVADA_INVALIDA`, `RESENA_SIN_CHECKIN`, con pruebas e2e actualizadas/nuevas.
- **Pruebas**: `catalogo.e2e-spec` deja de replicar el backfill (lo hace el trigger); `db-esquema-f1` amplía la holgura del bucle de reversión; `ola2-api` y `reputacion` cubren los códigos nuevos.
- **Documentación**: `docs/sistema/03_MODELO_DE_DATOS.md`, `docs/sistema/04_API_REST.md`, `docs/DECISIONES.md` (OLA4B1-01…08).

## Motivo
Cerrar los contratos del modelo final y dejar de leer columnas heredadas sin aplicar todavía el rename/drop destructivo (reservado a B3).

## Archivos afectados
- `packages/contracts/src/tipos/{pois,rutas}.ts`
- `apps/api/src/database/migrations/1796891000000-ApiModeloFinal.ts`
- `apps/api/src/modules/catalogo/{repositories/poi.repository.ts,services/catalogo.service.ts}`
- `apps/api/src/modules/anfitriones/{repositories/lugar.repository.ts,services/servicios.service.ts,services/tarifas.service.ts}`
- `apps/api/src/modules/gamificacion/services/resenas.service.ts`
- `apps/api/src/modules/rutas/services/rutas.service.ts`
- `apps/api/test/{catalogo,ola2-api,reputacion,db-esquema-f1}.e2e-spec.ts`
- `docs/sistema/{03_MODELO_DE_DATOS,04_API_REST}.md`, `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Notas
- `poi.horario`, `poi.fotos`, `poi.contacto`, `v_poi_api` y `itinerario_parada.traslado_km` **siguen existiendo** en B1; su retiro es B3 tras confirmar consumidores y con `trekko_test` para `up/down/up`.
- Las escrituras de admin/importador/lugares siguen tocando las columnas heredadas; el trigger las refleja en las tablas normalizadas. B3 invertirá esa dirección.
- No se ejecutó `seed:dev` ni se aplicó `down` en `trekko_dev`.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-4-B2 (Móvil v4 y sync).**

## Qué se agregó o cambió
- **WatermelonDB v4** (`VERSION_ESQUEMA = 4`): `tipo` en `pois`; `modo_transporte`/`distancia_total_m` en `itinerarios`; tablas `fichas`, `lugares`, `servicios`, `actividades`, `tarifas`, `prestadores`, `media`, `horarios`, `aportes` y `resenas`. Migración `v3→v4` aditiva con `addColumns` + `createTable`.
- **Repositorios**: `FichaLocalRepo` (fichas/subtipos, tarifas, prestador, media, horario, ofertas) y `ContenidoLocalRepo` (reseñas/aportes pendientes).
- **Sync v4**: el delta de POIs alimenta también `fichas`/`lugares`; se añaden pull completos de `/servicios` y `/actividades`; tarifas y detalle se cachean al abrirlos; reseñas/aportes se reintentan por REST con `opId`.
- **API**: `resena.op_id`/`aporte.op_id` (migración `IdempotenciaContenido`), `opId` en `CrearResenaPeticion`/`CrearAportePeticion`, deduplicación en los servicios y contratos.
- **UI**: chips de tipo en el directorio (Todos/Lugar/Actividad/Servicio); servicios y actividades abren `app/ficha/[id]`; reseña/aporte offline muestra «guardado en el dispositivo»; la purga de logout incluye el contenido propio.
- **Pruebas**: esquema local v4 y migración; pull de ofertas; cola de reseñas/aportes; fallback offline de ficha/tarifas; auth con la purga nueva.

## Motivo
Adoptar el modelo final en la caché móvil, mostrar los cuatro tipos en el directorio y cumplir «la reseña offline se sincroniza una sola vez».

## Archivos afectados
- `apps/mobile/src/core/db/{schema,migraciones}.ts`, `modelos/index.ts`, `modelos/modelos-final.ts`
- `apps/mobile/src/core/db/repositorios/{ficha-local,contenido-local,index}.ts`
- `apps/mobile/src/core/sync/{sync.service,index}.ts`
- `apps/mobile/src/features/catalogo/{types,filtros}.ts`, `components/FiltrosPoi.tsx`, `services/catalogo.service.ts`
- `apps/mobile/src/features/fichas/{services/fichas.service.ts,services/experiencia.service.ts,hooks/useExperiencia.ts}`
- `apps/mobile/src/features/auth/services/auth.service.ts`
- `apps/mobile/app/(tabs)/directorio.tsx`, `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/test/{esquema-local.test.ts,helpers/fakes-catalogo.ts}`, `src/features/auth/services/__tests__/auth.service.test.ts`
- `apps/api/src/database/migrations/1796892000000-IdempotenciaContenido.ts`
- `apps/api/src/modules/gamificacion/{dto/reputacion.dto.ts,repositories/resena.repository.ts,repositories/aporte.repository.ts,services/resenas.service.ts,services/aportes.service.ts}`
- `packages/contracts/src/tipos/reputacion.ts`
- `docs/sistema/{06_APP_MOVIL,07_OFFLINE_SYNC}.md`, `docs/DECISIONES.md`, `MODIFICACIONES.md`

## Notas
- El pull de servicios/actividades es completo porque el API no tiene delta para esas ofertas (OLA4B2-04). No se inventó el endpoint.
- La migración v4 no se puede ejecutar en Jest (sin puente WatermelonDB); `expo export` pasa y la validación en device queda pendiente.
- No se tocó `trekko_dev` ni se ejecutó `seed:dev`.

---

## Fecha y Paso/Spec
**2026-12-10 — OLA-4-B3 (Admin, limpieza y regresión).**

## Qué se agregó o cambió
- **Migración `LimpiezaLegado`**: retira `v_poi_api`, `poi.horario`, `poi.fotos`, `poi.contacto` y `itinerario_parada.traslado_km`. Antes reemplaza la función/trigger `sincronizar_ficha_desde_lugar()` para no leer `contacto` y elimina el trigger de transición. El `down` recrea columnas, datos derivados, vista, triggers y `traslado_km` con backfill desde `traslado_m`.
- **Escrituras**: admin (`PoiRepository`), lugares (`LugarRepository`) y seeds (`sembrarPois`, `limpiarLegadoDemo`) usan `database/esquema/horario-media.ts` para escribir `poi_horario`/`poi_horario_excepcion`/`media`; el instagram vive en `ficha.instagram`.
- **Itinerarios**: se deja de escribir/mapear `itinerario_parada.traslado_km`; la fuente es `traslado_m`.
- **Pruebas**: catálogo, rutas, traslados, sync, seeds, ola2 y esquema se adaptaron a las tablas normalizadas; el test de `v_poi_api` pasa a comprobar su ausencia; el `down/up` de B2 revierte y reaplica B1/B3 en orden.
- **Admin**: se mantiene el alcance de OLA-2 (prestadores, ofertas, aportes); negocios/suscripciones quedan deshabilitados y documentados (OLA4B3-06).
- **Documentación**: `docs/sistema/03_MODELO_DE_DATOS.md`, `docs/PROGRESO.md`, `docs/DECISIONES.md` (OLA4B3-01…07), `docs/planes/guias/README.md`.

## Motivo
Cerrar Ola 4 retirando el legado con un `down` real, dejar las escrituras en el modelo final y mantener la regresión verde.

## Archivos afectados
- `apps/api/src/database/migrations/1796893000000-LimpiezaLegado.ts`
- `apps/api/src/database/esquema/horario-media.ts`
- `apps/api/src/database/seeds/pois/index.ts`
- `apps/api/src/modules/catalogo/repositories/poi.repository.ts`
- `apps/api/src/modules/anfitriones/repositories/lugar.repository.ts`
- `apps/api/src/modules/rutas/{repositories/itinerario.repository.ts,entities/itinerario-parada.entity.ts}`
- `apps/api/test/{catalogo,rutas,traslados,sync,seeds-f1,ola2-api,db-esquema-f1}.e2e-spec.ts`
- `docs/sistema/03_MODELO_DE_DATOS.md`, `docs/PROGRESO.md`, `docs/DECISIONES.md`, `docs/planes/guias/README.md`, `MODIFICACIONES.md`

## Notas
- `trekko_dev` **no** se migró en esta ola; la limpieza se probó en `trekko_test` (`up/down/up`). El respaldo previo es `%TEMP%\trekko_dev_pre_ola4.dump`.
- El panel admin no tiene UI de negocios/suscripciones porque faltan `GET /admin/negocios` y BACK-11; se documenta como pendiente.
- `seed:dev` sigue sin sembrar POIs; `seed:demo` se adaptó a las tablas normalizadas.

