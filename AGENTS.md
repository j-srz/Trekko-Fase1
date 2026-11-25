# AGENTS.md — Trekko

Monorepo **spec-driven**. La implementación avanza un paso de `docs/specs/` a la vez y cada paso requiere aprobación humana antes del siguiente. Estado actual: **DB-01, BACK-01, FRONT-01, DB-02, DB-03, BACK-02, BACK-03, BACK-05, BACK-07, FRONT-02, FRONT-03, FRONT-04, FRONT-05 y DB-04 aprobados** (API NestJS 11 en `apps/api`, app Expo SDK 58 en `apps/mobile`, esquema F1 migrado, seeds base cargados, auth/perfiles reales, catálogo/POIs E-08…E-11, portal de anfitriones A-01…A-04, E-21/E-22, despliegue/seguridad, capa de datos offline-first, pantallas de autenticación con guardia de sesión, purga local y cableado de sync, Inicio/directorio/ficha POI con filtros y contacto directo, Mapa con clustering, ubicación en primer plano, filtros y hoja de POI, y rutas/itinerarios con `sync_operacion` y seed de Trekko Originals). **BACK-04 está implementado en `step/BACK-04` y queda pendiente de revisión humana** (generador puro en `packages/itinerario-core`, E-12…E-19 y handlers de sync listos para BACK-06). `main` está a punta de `step/DB-04`; tras aprobar BACK-04 se hará merge y la siguiente rama será **`step/BACK-06`**.

## Fuente de verdad y flujo de trabajo

- Las specs están en `docs/specs/` (no en `/specs`). Precedencia: spec original → contratos → `01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` → archivo del paso.
- Antes de codificar un paso: leer su archivo + `00`, `01` y los contratos. Si falta un dato o hay contradicción, **detenerse y preguntar**; no inventar endpoints, columnas ni versiones.
- Implementar **solo** el paso asignado y **solo** los archivos de su sección "Archivos permitidos". Cualquier archivo/decisión extra debe registrarse en `MODIFICACIONES.md` (raíz) y `docs/DECISIONES.md`, y el avance se marca en `docs/PROGRESO.md`.
- Ramas `step/<ID>`; un commit por tarea con Conventional Commits (`feat(catalogo): …`, `chore(db): …`).
- Archivos que el paquete **no incluye** (no inventarlos): `Trekko_Especificaciones.md` (fuente original). `docs/specs/QA/`, `FRONT-10` y `FRONT-11` aparecieron sin seguimiento de git durante BACK-03; no se revisaron ni se tocaron. Preguntar al llegar a esos pasos.
- Estructura obligatoria del repo y reglas de frontera: `docs/specs/01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` §2–§4. En resumen: un módulo solo importa de otro vía `modules/<otro>/index.ts`; SQL solo en `repositories/`; móvil `Screen → hook → service`; `packages/itinerario-core` sin Node/React/Expo.

## Comandos (pnpm vía corepack)

`corepack enable` falla con EPERM en esta máquina (Program Files); usar siempre el proxy:

```powershell
corepack pnpm install
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint          # ESLint 10 (flat config)
corepack pnpm --filter api lint:arch     # dependency-cruiser: fronteras de módulos
corepack pnpm --filter api test          # 25 suites / 234 pruebas del API + 3 suites / 17 del núcleo (requiere db:up)
corepack pnpm --filter api build
corepack pnpm --filter api start:dev      # API en :3000; Swagger en /docs
corepack pnpm --filter api seed:dev       # seeds DB-03/04 en trekko_dev (falla con NODE_ENV=production)
corepack pnpm --filter @trekko/itinerario-core test   # núcleo puro: 3 suites / 17 pruebas
corepack pnpm --filter @trekko/itinerario-core lint
corepack pnpm --filter api test:db
corepack pnpm --filter api exec jest --runInBand test/db-base.e2e-spec.ts   # un solo archivo
corepack pnpm --filter api exec jest --runInBand -t "PostGIS"               # un solo test
```

Comandos del móvil (`apps/mobile`, Expo SDK 58):

```powershell
corepack pnpm --filter mobile lint          # ESLint 9 (flat config + fronteras)
corepack pnpm --filter mobile typecheck     # tsc --noEmit
corepack pnpm --filter mobile test          # Jest 30 + RNTL (229 pruebas; 46 suites)
corepack pnpm --filter mobile start         # Metro / dev client
corepack pnpm --filter mobile exec expo prebuild --platform android --no-install
corepack pnpm --filter mobile exec expo run:android   # build local en el AVD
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
corepack pnpm --filter api seed:dev     # requiere ADMIN_SEED_CORREO/PASSWORD en apps/api/.env
```

- `seed:dev` (DB-03) corre con `tsx` sobre `src/database/seeds/index.ts`: municipios desde `data/municipios.csv` (INEGI), 6 categorías, admin + usuario sistema y 12 POIs `[DEMO]`. Es idempotente y se niega a ejecutarse con `NODE_ENV=production`. No usa `dist`, así que el CSV no necesita copiarse en el build.

- Docker Desktop debe estar corriendo. Contenedor `trekko-db-dev` (`postgis/postgis:17-3.7`), volumen `trekko_pgdata_dev`, publicado **solo** en `127.0.0.1:5432`.
- `initdb/01-extensiones.sql` corre **una sola vez** al crear el volumen: crea `trekko_test` e instala las extensiones. Si hay que recrear: `docker compose … down -v` (borra datos).
- `apps/api/.env` está ignorado por git. En un clon nuevo: copiar `.env.example` y usar la contraseña dev del compose (`trekko_dev_only`) o definir `POSTGRES_PASSWORD`.
- `data-source.ts` elige `TEST_DATABASE_URL` si `NODE_ENV=test` (Jest lo pone solo) o si el script es `db:migrate:test`; en cualquier otro caso usa `DATABASE_URL`. **Nunca** apuntar las pruebas a `trekko_dev`: el test ejecuta `up → down → up`.
- `db:migrate:test` no crea la BD: debe existir (la crea el initdb). El test de DB-01 aplica la migración por sí mismo.
- El `down` de `Base` **conserva `postgis`** y elimina `pgcrypto`, `citext` y `pg_trgm`. No editar migraciones ya aplicadas; crear una nueva.
- Las migraciones usan SQL crudo en `up/down`, nombre `<epoch-ms>-<PascalCase>.ts`, y el glob de `data-source.ts` carga `*.{ts,js}`.

## Trampas conocidas

- **NestJS está fijado en 11.2.11, NO en la 12 vigente**: Nest 12 se publica ESM-puro y **Jest 29 (fijado por la spec) no puede cargarlo**. No subir de major sin resolver primero la pila de pruebas (decisión B0101-01; reevaluar en BACK-07).
- `apps/api/test/db-base.e2e-spec.ts` **ya no afirma que no hay tablas de negocio** (ajuste DB-02, decisión DB02-04): su `up → down → up` revierte todas las migraciones aplicadas. Al añadir tablas nuevas no hay que volver a tocarlo.
- Hay un proyecto anterior en `..\Trekko\trekko-api` con su propio compose que ocupa **5432 y 3000** (`trekko-postgres`, `trekko-api`, `trekko-minio`). Fue detenido, no borrado. No eliminar sus volúmenes ni levantarlo mientras se trabaja aquí.
- Versiones fijadas a propósito y no obvias: **TypeORM 0.3.31**, **TypeScript 5.9.3**, **Jest 29.7 + ts-jest 29.4**, **NestJS 11.2.11** (ver arriba). No actualizar majors sin validar y registrar la decisión.
- **depcruiser (`lint:arch`) requiere `tsPreCompilationDeps: true`** (ya configurado): sin él, los imports usados solo como TIPO (p. ej. `constructor(ds: DataSource)`) se eliminan al transpilar y la regla de SQL solo-en-repositories dejaría pasarlos. También rechaza regex "inseguras": mantener los patrones simples.
- **depcruiser y `$1` (B0103-11):** en `pathNot` hay que escribir `'^apps/api/src/modules/$1/'` **sin escapar**. Con `\\$1`, el regex compilado (`\catalogo`, `\auth`…) interpreta el nombre del módulo como un escape de control y el permiso de imports internos deja de aplicar en módulos que empiezan por `c/n/r/t/u/x/b/f/v`. No volver a escapar esa sustitución.
- **Catálogo (BACK-03):** `Horario` se interpreta en `America/Mexico_City` (B0103-02), no en UTC. `GET /pois/cercanos` con `abiertoEn` filtra en TS sobre todos los candidatos del radio para que `total` sea real (B0103-06); es la prueba de 5 000 POIs la que vigila el coste. El delta de E-10 usa `PoiDelta` (`activo`, `actualizadoEn`) y `updated_at > actualizadoDesde` con orden `updated_at, id` (B0103-08).
- **Evento de suscripción (B0103-04):** `catalogo` escucha `anfitriones.suscripcion.activada|vencida` con `{ negocioId }`; es la única vía que cambia `poi.destacado`. BACK-05 emite `.vencida` también al cancelar.
- **TypeORM `UPDATE … RETURNING` (B0105-12):** `dataSource.query()` devuelve `[filas, afectadas]` para UPDATE/DELETE, no un array de filas. Hay que desestructurar `const [filas] = await …`. Con `filas[0]` se obtiene el array interno y los campos salen `undefined` (causó un 500 en los DTO con fechas).
- **Cuerpo crudo del webhook (B0105-05):** `main.ts` y `test/crear-app.ts` arrancan con `bodyParser: false` y registran `express.json({ limit: '1mb', verify })`. Si se vuelve a activar el parser por defecto, `req.rawBody` desaparece y E-22 rechaza todo con 401. El umbral de 100 KB se comprueba en el controlador (400), no con el 413 del parser.
- **CLI con `tsx` (B0105-11):** `tsx`/esbuild **no emite** la metadata de decoradores que Nest necesita; `NestFactory.createApplicationContext` falla con exit 1 silencioso si se usa `logger: false`. La CLI del importador usa `dataSource` + `crearAdminCatalogoParaCli` y vive en `src/cli/**`; el seed hace lo mismo con `DataSource`.
- **Fechas `date` (B0105-13):** `pg` convierte `date` a un `Date` local; los repositorios de suscripción proyectan `vigencia_inicio::text`/`vigencia_fin::text` para respetar `YYYY-MM-DD`.
- **Pasarela en dev (B0105-08):** con `PASARELA=mercadopago` pero sin `PASARELA_ACCESS_TOKEN` se usa el stub y se avisa; sin `PASARELA_WEBHOOK_SECRET` todo `/pagos/webhook` responde 401. Para probar webhooks hay que definir el secreto (la suite e2e lo fija a un valor de prueba).
- **Bounding box (B0105-01):** `POI_BBOX_MIN_LAT/MIN_LNG/MAX_LAT/MAX_LNG` limitan las altas de A-02 y el CSV; los valores por defecto son la extensión oficial de Aguascalientes (INEGI). No sustituirlos por coordenadas “razonables”.
- **`destacado` y `negocio`:** `PoiDetalle` hace `LEFT JOIN negocio` solo para `{ id, nombre, verificado }` (B0103-09); no se lee `suscripcion` ni `propietario_id`. El módulo no debe empezar a hacer JOIN a tablas de anfitriones más allá de ese resumen.
- **E2E de catálogo:** `test/catalogo.e2e-spec.ts` crea su propio municipio/categorías/negocio con prefijo `[E2E-CAT-<runId>]`, ejecuta migraciones en `beforeAll` y limpia en `afterAll`; no depende de los seeds. No reutilizar los POIs `[DEMO]` para esas pruebas.
- `packages/contracts` se consume COMPILADO (`dist`): tras editarlo hay que recompilar (los scripts del api ya lo encadenan; si se invoca `jest`/`tsc` a mano, compilar antes).
- El `JwtAuthGuard` global **ya es real desde BACK-02**: valida `Authorization: Bearer`, distingue `TOKEN_EXPIRADO` de `NO_AUTENTICADO` y consulta la cuenta en BD (roles/modo actuales, suspensión inmediata). Cualquier controlador nuevo debe marcarse `@Publico()` si no requiere JWT.
- **Auth (BACK-02):** el throttle de login es propio (`common/guards/login-throttle.guard.ts`, IP+correo, 60 s, storage en memoria) y el registro usa `ON CONFLICT (correo) DO NOTHING` para no loguear el hash bcrypt en INSERT fallidos. Los e2e de auth usan correos `auth-e2e-*@trekko.test` y limpian en `afterAll`. `apps/api/test/validacion.e2e-spec.ts` usa un controlador efímero con `@Publico()` porque el guard ya exige token.
- **Swagger (BACK-02/BACK-03):** las rutas y esquemas de auth y catálogo están documentados, pero `main.ts` aún no llama `.addBearerAuth()` (fuera de los archivos permitidos de esos pasos); queda para BACK-07 (B0102-18).
- El `package.json` raíz define scripts `db:up/db:down/db:logs`; los scripts de BD de la app viven en `apps/api/package.json`.
- La CI (`.github/workflows/ci.yml`) **nunca se ha ejecutado**: el repo no tiene remote. Ejecutarla al publicar el repo.
- **Móvil: ESLint está en 9.39.5, no en 10** (F0101-05). `eslint-config-expo@58.0.4` arrastra `eslint-plugin-react@7.37.5`, que usa `context.getFilename` (eliminado en ESLint 10); el api sí sigue en 10.15.0. No "unificar" majors sin verificar esos plugins.
- **Jest 30 y `eslint-import-resolver-typescript` necesitan el VC++ Redistributable 2015-2022 en Windows** (usan `unrs-resolver`, un binding nativo). Si `jest` falla con "Cannot find native binding" o el lint con "Resolve error", falta `msvcp140.dll`. Workaround local verificado en esta máquina: prepend de `C:\Program Files\Android\Android Studio\jbr\bin` al `PATH` antes de `lint`/`test` (F0101-08).
- El `jest.config.js` del móvil **expande el preset** (`require('jest-expo/jest-preset')`) en vez de usar `preset:`: Jest 30 no lo resuelve con los `node_modules` aislados de pnpm de este entorno (F0101-07).
- **Expo SDK 58 fijada a propósito** (RN 0.88.1, React 19.3.0, TS 6.0.3, Jest 30). **WatermelonDB 0.28.0 se parcheó para RN 0.88** (FRONT-02, decisión F0202-01); ver trampa más abajo. Antes de subir de SDK, revalidar el parche y el dev build físico.
- `expo prebuild` genera `apps/mobile/android|ios` (ignorados por git). El tema claro en Android requiere `expo-system-ui`; sin él `userInterfaceStyle` se ignora.
- **El development build Android no se pudo generar en esta máquina** (F0101-19): la ruta `Trekko - copia` rompe el `prefab_command.bat` de AGP, las rutas largas de `.pnpm` exceden `CMAKE_OBJECT_PATH_MAX` y ninja entra en bucle (`build.ninja still dirty`). Reintentar en una ruta corta sin espacios (`C:\trekko`) con VC++ Redistributable instalado, o compilar en CI Linux/EAS. No es un defecto del código: `prebuild` y `expo export` sí pasan.
- El test `apps/mobile/test/lint-fronteras.test.ts` **ejecuta el CLI de ESLint**: es lento (~1 s por caso) y necesita el runtime MSVC anterior. No sustituirlo por una copia de las reglas.
- `pnpm install` avisa "Ignored build scripts: esbuild, bcrypt…"; es esperado (`tsx` funciona igual y `bcrypt@6` usa prebuilds en runtime, verificado).
- **FRONT-02 — WatermelonDB en RN 0.88:** el parche nativo vive en `patches/@nozbe__watermelondb@0.28.0.patch` y se aplica con `patchedDependencies` de `pnpm-workspace.yaml`. Corrige iOS (`RCTCxxBridge *`→`RCTBridge *` + categoría `-runtime`) y Android (`buildFeatures { buildConfig true }`). El adaptador usa `SQLiteAdapter({ jsi: false })` porque el JSI síncrono no está verificado en RN 0.88 (F0202-01). **No** borrar el parche ni pasar a `jsi: true` sin validar en un device físico.
- **FRONT-02 — decoradores y contratos en el móvil:** `apps/mobile/tsconfig.json` tiene `experimentalDecorators: true` (WatermelonDB) y los modelos usan `static override table` (por `noImplicitOverride`). El móvil importa `@trekko/contracts` **solo con `import type`** (Metro/Jest no lo empaquetan); `tsc --noEmit` sí necesita su `dist`, por eso el job `mobile` de CI compila contratos antes (F0202-12). Un import runtime nuevo de contratos también requeriría `dist` en Metro/Jest.
- **FRONT-02 — sesión y sync:** los tokens viven en SecureStore + caché en memoria; el cliente hace **un solo** `POST /auth/refresh` concurrente (mutex) y solo reintenta ante `TOKEN_EXPIRADO`. `ErrorApi.statusCode === 0` (`ERROR_DE_RED`) marca errores locales reintentables. El cableado de `restaurarSesion()` y del disparo "recuperó señal" al layout raíz lo completó FRONT-03 (F0202-10).
- **FRONT-03 — guardia y arranque:** `app/_layout.tsx` muestra `Cargando` hasta `hidratado` y `useArranqueSesion()` (en `features/auth/hooks/useSesion.ts`) restaura SecureStore, redirige (`/login` sin sesión, `/inicio` desde `(auth)`) y dispara `syncService.sincronizar()` al autenticar y al recuperar señal. `app/index.tsx` sigue redirigiendo a `/inicio`; no sustituir la guardia por `Stack.Protected` sin revisar ese redirect. La restauración sin red se basa en la existencia de tokens: el refresco/cierre lo resuelve el primer `401 TOKEN_EXPIRADO`.
- **FRONT-03 — registro y logout:** E-01 deja la sesión iniciada (no se pasa por login). El logout es best-effort (E-04) y purga `itinerarios`, `itinerario_paradas` y `cola_sync`; conserva catálogo, `meta_sync` y `rutas`. No ampliar el purge sin cambiar F0303-05.
- **FRONT-03 — pruebas y formularios:** `test/configurar-pruebas.ts` sustituye `@/core/db/database` porque Jest no tiene el puente nativo de WatermelonDB (cualquier test que importe pantallas con sync/DB depende de ese doble) y `eslint.config.mjs` desactiva `import/first` y `no-restricted-imports` **solo** en archivos de prueba. `Campo` acepta `tipoTeclado`, `autoCompletar`, `tipoContenido` y `accion`; los valores técnicos y testIDs viven en `features/auth/types.ts` para cumplir `react/jsx-no-literals`. El aviso de privacidad es un borrador (`VERSION_AVISO_PRIVACIDAD = '2026-11-24'`).
- **FRONT-04 — datos de ficha:** `PoiDelta` (E-10) solo trae el resumen; `descripcion`, `direccion`, `horario`, `contacto`, `fotos` y `duracionVisitaMin` se cachean al abrir `GET /pois/:id` (F0404-02). Por eso offline la ficha funciona para lo ya abierto y, si no, muestra el resumen con estados explícitos. El filtro de tiempo solo considera duraciones cacheadas (F0404-03); ampliar `PoiDelta` es un pendiente de backend. `abiertoAhora` se recalcula en cliente con `features/catalogo/services/horario.ts` (réplica de `HorarioService`), no se guarda.
- **FRONT-04 — observables y sync:** `PoiLocalRepo.observarPoisActivos` usa `experimentalSubscribeWithColumns` con las columnas de la tarjeta; con `observe()` la tarjeta no se repinta al cachear el detalle. `guardarDetalle` actualiza o crea el POI (enlaces profundos) sin tocar `actualizadoEn`. `SyncService` escribe `ultima_sincronizacion` en `meta_sync` al completar pull + push; el banner de Inicio lo lee de ahí.
- **FRONT-04 — pruebas:** `test/configurar-pruebas.ts` mockea NetInfo con el doble oficial; Inicio y la ficha se prueban con hooks mockeados y los hooks con `test/helpers/fakes-catalogo.ts`. `react-hooks/set-state-in-effect` obliga a diferir la suscripción y el sync con `setTimeout(0)`; no volver a llamar `setState` directamente en el cuerpo de un efecto.
- **FRONT-05 — mapas y clave:** `react-native-maps` está fijado en **1.29.11** y `expo-location` en **58.0.22** (versiones del SDK 58). La clave de Google Maps se lee de `GOOGLE_MAPS_API_KEY` en `app.config.ts` (nunca en el repo) y el plugin solo se registra si existe. Sin clave, `expo export` pasa e iOS usa Apple Maps por defecto, pero **Android no pinta teselas** hasta configurarla. `extra.googleMapsHabilitado` decide el provider en runtime.
- **FRONT-05 — `expo install` en este entorno:** `expo install` lanza `pnpm` y falla con `spawn pnpm ENOENT`. Instalar con `corepack pnpm --filter mobile add <paquete>@<versión exacta>` usando las versiones de `expo/bundledNativeModules.json`; no cambiar a `latest`.
- **FRONT-05 — ubicación:** solo `requestForegroundPermissionsAsync` + `getCurrentPositionAsync` puntual (límite 15 s). **Nunca** añadir `requestBackgroundPermissionsAsync`, `watchPositionAsync` ni `ACCESS_BACKGROUND_LOCATION`; el permiso se pide solo desde el botón «Usar mi ubicación», no al montar la pestaña.
- **FRONT-05 — clustering:** es propio por rejilla (`services/agrupacion.service.ts`, 8 × 8 celdas según la región). No añadir `react-native-map-clustering` sin validarlo con RN 0.88; el algoritmo puro es lo que permiten probar `MapaPois` y sus tests.
- **FRONT-05 — E-08 y caché:** `guardarResumen` (en `PoiLocalRepo`) actualiza/crea el resumen de E-08 **sin tocar `actualizado_en`**; esa marca es del delta E-10. E-08 se pagina con `limit=50` y tope de 10 páginas. `distanciaM` del API no se persiste: se recalcula con haversine y solo se muestra si el origen es la ubicación real del usuario.
- **FRONT-05 — haversine:** `features/mapa/services/cercania.service.ts` replica intencionalmente `apps/api/src/common/utils/geo.ts` (`RADIO_TIERRA_M = 6_371_008.8`) porque `packages/itinerario-core` aún no existe. Al implementar BACK-04, moverlo y eliminar la copia móvil (F0505-01).
- **FRONT-05 — pruebas nativas:** `test/configurar-pruebas.ts` mockea `react-native-maps` y `expo-location` (Jest no tiene esos módulos nativos); el doble de `Marker` conserva `testID`, etiquetas y `onPress`. No sustituirlo por un mock vacío: ahí se apoyan las pruebas de pines, grupos y hoja. El mapa real y los permisos siguen pendientes de device (F0101-19).
- **DB-03 — no inventar coordenadas ni contraseñas.** `seeds/data/municipios.csv` sale del Catálogo Único de Claves Geoestadísticas de INEGI (`https://gaia.inegi.org.mx/wscatgeo/v2/localidades/{cvegeoMun}`, DB03-01). Los 12 POIs demo usan desplazamientos sintéticos ≤ ±0.01° del centroide oficial y llevan `[DEMO]` (DB03-06). `ADMIN_SEED_*` vive solo en `apps/api/.env`; el seed no sobrescribe la contraseña de un admin existente (DB03-04). No reemplazar el CSV por coordenadas “razonables”.
- **BACK-07 — Docker/Compose:** la imagen final copia el árbol de dependencias de `pnpm install --prod --filter api...` (no `pnpm deploy --legacy`: dejaba enlaces absolutos). `infra/docker/entrypoint.api.sh` corre migraciones compiladas con `MIGRATION_DATABASE_URL` (rol `trekko_owner`) y arranca con `DATABASE_URL` (rol `trekko_app`). No publicar 5432 ni 3000: solo Nginx expone 80/443.
- **Compose y valores negativos (B0107-19):** `${VAR:--102.874177}` pierde el signo (Compose lo interpreta mal). Los cuatro `POI_BBOX_*` son obligatorios (`:?`) y viven en `infra/docker/.env`; `.env.prod.example` es el único `.env.*` versionado.
- **Nginx (B0107-08):** `trekko.conf` es una plantilla `${DOMAIN}`; se monta un `default.conf` vacío porque el de la imagen captura `localhost` en staging. HSTS/CSP/Permissions-Policy los pone Nginx; helmet no repite HSTS.
- **k6 (B0107-12):** el catálogo exige JWT; `infra/k6/pois-cercanos.js` hace `setup()` con registro/login efímero. La prueba usa `trekko_k6` (300 POIs `[K6]` + seeds) y la elimina; nunca apunta a `trekko_dev`.
- **gitleaks (B0107-14):** `infra/gitleaks.toml` solo permite credenciales desechables de `apps/api/test/*.e2e-spec.ts` y placeholders. Un secreto real en otro archivo sigue fallando; CI escanea el historial completo.
- **CI/CD (B0107-13):** `deploy.yml` se dispara con `workflow_run` solo si CI terminó en verde sobre `main`, publica en GHCR, firma con cosign y despliega por SSH con rollback. **No se ha ejecutado**: no hay remoto ni VPS. En el servidor hacen falta `VPS_*` y `docker login ghcr.io` si el paquete es privado.
- **Respaldos (B0107-11):** `backup.sh` cifra con AES-256-CBC/PBKDF2 y retención 7 días; `restore-test.sh` restaura en una BD temporal y compara conteos. En Windows/Git Bash la ruta de la frase de paso se convierte con `cygpath`; no cambiar a `-pass file:/tmp/...` directo.
- **Tests de seguridad (B0107-15):** `apps/api/test/seguridad.e2e-spec.ts` cubre OWASP A01–A10. El reporte de aceptación está en `qa/reporte-owasp-2026-11-24.md`; no confundir con `docs/specs/QA/` (sin seguimiento de git y no tocado).
- **Docker disponible en esta máquina** (Desktop 29.9.1 / Compose v5.6.0). `docker compose -f infra/docker/docker-compose.prod.yml up -d --build` valida con TLS autofirmado (`DOMAIN=localhost`) tras `infra/scripts/generar-certificado-staging.sh`; limpiar con `down -v` al terminar.
- **DB-04 — orden diferible:** `uq_ruta_poi_orden` es `DEFERRABLE INITIALLY DEFERRED`. Para reordenar dos paradas hay que hacerlo **dentro de una transacción** y seleccionando por `poi_id` (un `UPDATE … WHERE orden = 2` afecta a las dos filas y deja el estado inválido). Fuera de una transacción, el primer `UPDATE` choca con `23505`.
- **DB-04 — seed Originals (actualizado en BACK-04):** `seeds/rutas-originals.ts` ya **no** tiene constantes propias: `sembrarRutasOriginals` recibe `crearConfiguracion().itinerario` (`ITINERARIO_TARIFA_KM=5`, `ITINERARIO_VELOCIDAD_KMH=40`, `ITINERARIO_FACTOR_RUTA=1.3`). Las rutas ya sembradas en `trekko_dev` conservan los importes calculados con factor 1.0 (DB04-03) porque el seed es idempotente por `(autor_id = sistema, titulo)`; un volumen nuevo usa 1.3. No borrar ni recalcular rutas existentes sin aprobación (BACK04-07).
- **BACK-04 — núcleo puro:** `packages/itinerario-core` se consume **compilado** (`dist`). Los scripts del api ya encadenan `tsc -p ../../packages/itinerario-core/tsconfig.json`; si se invoca `jest`/`tsc` a mano, compilar antes. `pnpm --filter api test` ejecuta también las pruebas del núcleo; `lint` y `lint:arch` lo cubren (regla `itinerario-core-puro`). No importar Node/Nest/React/Expo en `src/`.
- **BACK-04 — generación:** toda la lógica vive en `generarItinerario`; el servicio Nest solo consulta `CatalogoService.obtenerCandidatosItinerario` y arma `config` desde `ConfigService`. El filtro por día y `POI_CERRADO_OMITIDO` viven en el núcleo (no pre-filtrar en SQL, BACK04-05). La `mediaGlobalC` es la media de `puntuacionVisible` o 4.0. El hospedaje es una sola parada al final del día 1 y no consume `duracionHoras` (BACK04-06).
- **BACK-04 — itinerario guardado:** `itinerario.parametros` guarda la `ItinerarioPropuesta` **completa** para round-trip exacto; las columnas normalizadas también se pueblan. E-13 valida estructura, POIs y coherencia de totales, pero **no regenera** (modo offline). Tolerancias: 0.01 MXN por parada y 1 min por parada. `DELETE` es idempotente 204; repetir un `opId` borrado devuelve 200 con el mismo id.
- **BACK-04 — rutas:** `estado_ruta` solo cambia en `RutasService.transicionarPublicacion` (`borrador → validada → publicada`, una transacción), y `rutas.ruta.publicada` se emite tras el commit. `PATCH`/`publicar` solo desde borrador (409 si no); ajenas → 404. E-19 requiere `fecha`, es idempotente por `opId`, incrementa `usos` y emite `rutas.ruta.usada` solo la primera vez por `(usuario, ruta)` vía `itinerario.origen_ruta_id`. No añadir una tabla de usos.
- **BACK-04 — sync:** `ItinerarioSyncHandler` está listo y exportado, **sin registrar**. BACK-06 debe envolverlo con `@SyncHandler('itinerario.guardar'|'itinerario.eliminar')` y pasar el `opId` de la operación (no viene en `datos`).
- **BACK-04 — factor 1.3 y Tabla 27:** el caso Tabla 27 de las pruebas del núcleo pasa `factorRuta: 1` explícitamente (los 40 km del ejemplo son efectivos); el API usa `ITINERARIO_FACTOR_RUTA=1.3`. No “corregir” la prueba al alza ni cambiar el default de D-05.

- **DB-04 — limpieza en pruebas:** `ruta_poi.poi_id` es `ON DELETE RESTRICT` y `ruta.autor_id` no tiene cascada. Cualquier e2e que borre POIs o usuarios debe borrar antes `ruta`/`ruta_poi` (ver `seeds-f1.e2e-spec.ts`, DB04-05). `db-esquema-f1.e2e-spec.ts` revierte en bucle las migraciones posteriores a DB-02 antes de su `down` (DB04-06); no volver a un único `undoLastMigration()`.
- **DB-04 — límites:** `ruta` no admite columnas de grupo/viaje (§7 de la spec) y `sync_operacion.estado` es `text` con `CHECK ('ok','rechazada')`, **no** un enum. `/sync` (BACK-06) usa `op_id` como clave de idempotencia global: `sync_operacion` y `itinerario.op_id` ya están preparados.
