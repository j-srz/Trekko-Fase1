# Infraestructura de Trekko (BACK-07)

Esta carpeta contiene el despliegue de producción en un VPS con Docker, Nginx,
Certbot, respaldos cifrados, respaldo/restauración de prueba, k6 y los scripts
de verificación. **Ningún secreto se versiona aquí**: los valores reales viven
en `infra/docker/.env` (ignorado por git) o en los secretos de GitHub.

## 1. Componentes

| Componente | Imagen | Puertos | Red |
|---|---|---|---|
| `nginx` | `nginx:1.27-alpine` | **80/443 publicados** | `trekko_interna` |
| `api` | `trekko-api` (build multi-etapa) | `expose 3000` (sin publicar) | `trekko_interna` |
| `db` | `postgis/postgis:17-3.7` | **sin `ports`** | `trekko_interna` |
| `valhalla` | `ghcr.io/valhalla/valhalla:3.9.3` | `expose 8002` (sin publicar) | `trekko_interna` |
| `certbot` | `certbot/certbot` | ninguno | `trekko_interna` |

- La BD solo es alcanzable desde la red interna de Docker. Prohibido publicar
  `5432` (ni en `127.0.0.1` en producción).
- La API no publica puertos: Nginx es el único punto de entrada.
- Valhalla tampoco publica `8002`: solo lo alcanza la red interna de Compose
  como `http://valhalla:8002` (ver §10).
- La imagen final del api corre como usuario `node` (no root), sin
  devDependencies, sin `src`/`test`, sin `.env` y con `HEALTHCHECK` contra
  `/health`.

## 2. Preparación del servidor

1. Instalar Docker Engine + Compose plugin, Git y `ufw`.
2. Clonar el repositorio en `/opt/trekko` (o el directorio que se use).
3. Crear los secretos:

   ```sh
   cp infra/docker/.env.prod.example infra/docker/.env
   # Editar contraseñas, dominio, JWT_ACCESS_SECRET, CORS_ORIGINS y pasarela.
   chmod 600 infra/docker/.env
   ```

   Usa contraseñas **URL-safe** (`A-Z a-z 0-9 - _ . ~`): se insertan sin
   codificación en `DATABASE_URL` y `MIGRATION_DATABASE_URL`.

4. Emitir el certificado de Let's Encrypt (una sola vez, con el dominio ya
   apuntando al VPS y el puerto 80 abierto):

   ```sh
   set -a; . infra/docker/.env; set +a   # carga DOMAIN y CERTBOT_EMAIL
   docker run --rm -p 80:80 \
     -v "$PWD/infra/nginx/certs:/etc/letsencrypt" \
     certbot/certbot certonly --standalone \
     -d "$DOMAIN" --email "$CERTBOT_EMAIL" --agree-tos --no-eff-email
   ```

   En staging/local sin dominio se puede usar el autofirmado:

   ```sh
   DOMAIN=localhost sh infra/scripts/generar-certificado-staging.sh
   ```

5. Levantar:

   ```sh
   docker compose -f infra/docker/docker-compose.prod.yml up -d --build
   docker compose -f infra/docker/docker-compose.prod.yml ps
   curl -fsS https://<dominio>/health
   # En staging con certificado autofirmado: curl -kfsS https://localhost/health
   ```

   El `entrypoint.api.sh` aplica las migraciones con `MIGRATION_DATABASE_URL`
   (rol dueño) y arranca Node con `DATABASE_URL` (rol de aplicación).

6. Firewall y SSH (fuera de Docker):

   ```sh
   ufw default deny incoming
   ufw allow 22/tcp
   ufw allow 80/tcp
   ufw allow 443/tcp
   ufw enable
   # /etc/ssh/sshd_config: PasswordAuthentication no; PermitRootLogin prohibit-password
   ```

   Los únicos puertos abiertos deben ser **22, 80 y 443**. Verificación:
   `sh infra/scripts/verificar-puertos.sh` (usa contenedores nmap).

## 3. Roles de PostgreSQL

- `POSTGRES_OWNER_USER` (`trekko_owner`): dueño del esquema; solo lo usan las
  migraciones del entrypoint (`MIGRATION_DATABASE_URL`).
- `APP_DB_USER` (`trekko_app`): solo `SELECT/INSERT/UPDATE/DELETE` y `EXECUTE`;
  es el que usa la API (`DATABASE_URL`).

`infra/docker/initdb-prod/01-extensiones-y-roles.sh` crea ambos roles en la
primera inicialización del volumen. Para una BD ya existente hay que crearlos
manualmente una vez (mismo SQL) antes de cambiar `DATABASE_URL`.

Comprobación de mínimo privilegio:

```sh
docker exec -it trekko-db-prod psql -U trekko_app -d trekko -c "CREATE TABLE x(y int)"
# ERROR: permission denied for schema public  ← correcto
docker exec -it trekko-db-prod psql -U trekko_app -d trekko -c "SELECT count(*) FROM migrations"
# funciona (solo DML)
```

## 4. Certificados y renovación

- `certbot` renueva cada 12 h en su contenedor y escribe en
  `infra/nginx/certs` (mismo bind mount que Nginx).
- Tras una renovación, recargar Nginx:

  ```sh
  docker compose -f infra/docker/docker-compose.prod.yml exec nginx nginx -s reload
  ```

  Programar en cron (2 veces al día):

  ```cron
  0 4,16 * * * docker compose -f /opt/trekko/infra/docker/docker-compose.prod.yml exec -T nginx nginx -s reload
  ```

- Nginx fuerza TLS 1.2/1.3, HSTS, CSP, `server_tokens off`, cuerpo máximo de
  1 MB y el upgrade WebSocket de `/ws` (listo para Fase 2).

## 5. Respaldos cifrados

`infra/scripts/backup.sh`:

- `pg_dump --format=custom` (comprimido) desde el contenedor `db`.
- Cifrado AES-256-CBC con PBKDF2 (200 000 iteraciones) y una frase de paso en
  un archivo fuera del repositorio.
- Retención de 7 días (`RETENCION_DIAS`) y `.sha256`.

```sh
# Crear la frase de paso una sola vez (no versionar):
openssl rand -base64 48 > /etc/trekko/backup.pass
chmod 600 /etc/trekko/backup.pass

# Cron diario:
15 3 * * * BACKUP_PASSPHRASE_FILE=/etc/trekko/backup.pass \
  sh /opt/trekko/infra/scripts/backup.sh >> /var/log/trekko-backup.log 2>&1
```

`infra/scripts/restore-test.sh` restaura el último respaldo en una BD temporal,
compara conteos con la BD de origen y elimina la BD temporal:

```sh
BACKUP_PASSPHRASE_FILE=/etc/trekko/backup.pass \
  sh infra/scripts/restore-test.sh

# Cron mensual (día 1, 04:30):
30 4 1 * * BACKUP_PASSPHRASE_FILE=/etc/trekko/backup.pass \
  sh /opt/trekko/infra/scripts/restore-test.sh >> /var/log/trekko-restore.log 2>&1
```

La evidencia de la restauración local de BACK-07 está en
`qa/evidencia-respaldo-2026-11-24.md`.

## 6. CI/CD y rollback

- `.github/workflows/ci.yml`: lint, arquitectura, pruebas con PostGIS, build,
  `pnpm audit --prod --audit-level high` y build de la imagen.
- `.github/workflows/deploy.yml`: se dispara cuando **CI termina en verde sobre
  `main`** (o manualmente). Construye la imagen con el SHA, la publica en GHCR,
  la firma con **cosign keyless** y la despliega por SSH.
- Secretos de GitHub: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`,
  `VPS_KNOWN_HOSTS`; opcionales `VPS_PORT`, `VPS_DEPLOY_DIR`.
- En el VPS, si el paquete GHCR es privado, hacer una vez
  `docker login ghcr.io` con un token de solo lectura.
- `infra/scripts/deploy.sh <imagen:tag>` conserva la imagen anterior, espera el
  `HEALTHCHECK` y **revierte** si la nueva no llega a `healthy`.
- `docker-compose.prod.yml` acepta `API_IMAGE`; en el VPS el workflow exporta la
  imagen `ghcr.io/<repo>/api:<sha>`.

> **Estado real:** el repositorio aún no tiene remoto ni VPS, así que CI/CD no
> se ha ejecutado. La imagen y el compose sí se validaron localmente (ver
> `qa/reporte-owasp-2026-11-24.md`).

## 7. Observabilidad y alertas

- Logs Pino con `requestId`; redacción de `Authorization`, cookies, contraseña,
  refresh token y firma del webhook.
- `AuditoriaInterceptor` registra:
  - `auth.login_fallido` con `requestId`, IP y **hash** del correo (nunca el
    correo ni la contraseña);
  - `admin.accion` / `admin.accion_fallida` con `requestId`, `usuarioId`,
    método, ruta y status.
- TypeORM usa `TypeOrmLoggerRedactado`: los errores SQL se registran sin
  parámetros (evita filtrar un hash bcrypt).
- Monitor de uptime externo recomendado (UptimeRobot/BetterStack): HTTPS a
  `https://<dominio>/health`, cada 1 minuto, alerta a correo/Telegram.
- Para alertas por webhook genérico, cualquier monitor puede llamar a un
  endpoint propio; el contrato de `/health` es `200 {"status":"ok"}`.
- Tasa de 5xx: configurar la alerta en el panel del proveedor de logs (Pino →
  stdout; recoger con `docker logs` o un agente).

## 8. Prueba de carga (k6)

```sh
# Requiere Docker y apps/api/.env con ADMIN_SEED_*.
sh infra/scripts/prueba-carga-k6.sh
```

Crea una BD temporal `trekko_k6`, aplica migraciones, siembra 300 POIs `[K6]`,
levanta la imagen de producción en `:3001` y ejecuta **50 VUs durante 2 min**
con umbral p95 < 1 s. Al terminar elimina contenedor y BD. Evidencia:
`qa/evidencia-k6-2026-11-24.md`.

## 9. Decisiones operativas y pendientes

- **Throttle en memoria (F1):** hay un solo contenedor de API. Si se escala a
  varias réplicas, el límite por IP dejará de ser global; migrar el storage de
  `@nestjs/throttler` a Redis (B0107-02).
- **Mercado Pago:** se mantiene el esquema HMAC genérico aprobado
  (`X-Pasarela-Firma`) porque no hay credenciales ni el manifiesto oficial en
  las specs. Al integrar cobros reales, implementar `x-signature`
  (`id/request-id/ts`) y probar contra el sandbox (B0105-08, B0107-03).
- **Refresh tokens:** no hay job de limpieza de filas expiradas/revocadas; el
  DDL no lo exige. Programarlo en una fase posterior.
- **Webhook:** el throttle global también aplica a `/pagos/webhook`; si la
  pasarela reintenta en ráfaga, definir un límite dedicado.
- **NestJS 11:** se mantiene en Fase 1 por el conflicto ESM con Jest 29
  (B0101-01). Reevaluar Nest 12 + Vitest en Fase 2.
- **Rotación de secretos:** cambiar valores en `infra/docker/.env` y
  `docker compose ... up -d`. Rotar `JWT_ACCESS_SECRET` invalida los access
  tokens vigentes (15 min); los refresh siguen válidos hasta revocarlos.
  Rotar `POSTGRES_OWNER_PASSWORD`/`APP_DB_PASSWORD` exige `ALTER ROLE` en la BD
  y recrear el contenedor del api.
- **Swagger:** deshabilitado en producción (`SWAGGER_ENABLED=false`). Si se
  habilita, ajustar la CSP de Nginx para `/docs`.

## 10. Valhalla (ruteo, OLA-3-B1)

Motor de ruteo autoalojado para llenar `traslado` (perfiles `auto`,
`pedestrian` y `bicycle`) sin llamar al motor durante la petición del usuario
(decisión D5 y corrección C1). El generador solo lee `traslado`; este servicio
lo consume el worker de OLA-3-B2.

| Aspecto | Valor |
|---|---|
| Imagen | `ghcr.io/valhalla/valhalla:3.9.3` (tag fijo, no `latest`) |
| Digest | `sha256:cf618ccafdead96829282acc81a70aa00947c2f28ddcf118f0194acf2fbc7e9d` |
| Puerto | dev: `127.0.0.1:8002:8002` (solo loopback); prod: solo `expose 8002`, sin `ports` |
| Red | `trekko_interna_dev` (dev) / `trekko_interna` (prod) |
| Alias interno | `http://valhalla:8002` |
| Acceso desde el host (solo dev) | `http://127.0.0.1:8002` (loopback) |
| Healthcheck | `GET /status` (200; devuelve `version` y `tileset_last_modified`) |
| Datos | bind mount `infra/valhalla/data:/data` (dev `rw`; prod `ro` + `read_only`) |
| Límites | `mem_limit: 1g`, `cpus: 2.0`; `restart: unless-stopped` |
| Extracto | Geofabrik México recortado al bbox de Aguascalientes + 0.05° |

### 10.1 Arranque

Desarrollo (con `trekko-db-dev` ya arriba):

```sh
sh infra/valhalla/descargar-extracto.sh   # una vez, o al actualizar el extracto
sh infra/valhalla/generar-tiles.sh
docker compose -f infra/docker/docker-compose.dev.yml up -d valhalla
docker compose -f infra/docker/docker-compose.dev.yml ps valhalla   # healthy
curl -fsS http://127.0.0.1:8002/status   # loopback de desarrollo
```

En desarrollo el API corre en el host (Nest en `:3000`), por eso el compose
publica `8002` **solo en `127.0.0.1`**. El worker de B2 usa
`http://127.0.0.1:8002`; desde otros contenedores de la red interna también
responde como `http://valhalla:8002`. El loopback no sale del equipo: no se
publica en `0.0.0.0` ni en la LAN.

Producción (en el VPS, **antes** de levantar el compose):

```sh
sh infra/valhalla/descargar-extracto.sh
sh infra/valhalla/generar-tiles.sh
docker compose -f infra/docker/docker-compose.prod.yml up -d valhalla
```

Los scripts son idempotentes en el sentido de que rehacen el extracto y los
tiles; el `.osm.pbf` y los tiles **no se versionan** (`infra/valhalla/.gitignore`).
El servicio de producción monta `data/` en solo lectura y corre con
`read_only: true`: los tiles se regeneran **fuera** del contenedor del servicio
(con `generar-tiles.sh`), no dentro.

La API no declara `depends_on: valhalla`: el generador nunca llama al motor en
la petición y, si Valhalla no está disponible, usa el respaldo de línea recta
(× 1.35 ÷ 40 km/h). El worker de B2 tampoco debe bloquear el arranque de la API.

### 10.2 Extracto OSM

Metadata completa y verificable en `infra/valhalla/extracto.json`:

| Campo | Valor |
|---|---|
| `version_red` | `osm-2026-12-10` |
| Fuente | `https://download.geofabrik.de/north-america/mexico-latest.osm.pbf` |
| Fecha del archivo fuente | `Wed, 09 Dec 2026 23:42:24 GMT` |
| MD5 Geofabrik (verificado) | `04f507c8a67f81dc0ea738d2e0d8cd99` |
| SHA-256 fuente | `b2c42d9d…a598fd` |
| Datos OSM hasta | `2026-12-07T21:44:40Z` |
| Recorte | `osmium extract --strategy simple --bbox -102.924177,21.572266,-101.785289,22.509590` |
| BBox oficial (INEGI) | `21.622266, -102.874177, 22.45959, -101.835289` |
| Buffer | `0.05°` (~5.5 km) en cada lado |
| Extracto | `aguascalientes.osm.pbf`, 5 401 938 bytes |
| SHA-256 extracto | `3edaca87b0b8b471f793074525616e9f2c171d2659819d6a0a1dba2abce4a550` |
| Contenido | 548 547 nodos, 85 291 vías, 390 relaciones |

El buffer evita cortar calles en el borde. Se usa `--strategy simple` porque
`complete_ways`/`smart` indexan todos los nodos de México y agotan los ~3.7 GB
de la VM de Docker Desktop de este equipo; con el buffer de 5.5 km, los cortes
quedan fuera del estado y no afectan las rutas del piloto. En un equipo con más
RAM se puede usar `complete_ways` cambiando una línea del script.

**Licencia y atribución:** los datos son © colaboradores de OpenStreetMap y se
distribuyen bajo **ODbL 1.0** (<https://www.openstreetmap.org/copyright>). Al
mostrar rutas o distancias derivadas hay que mantener la atribución a
OpenStreetMap. El extracto y los tiles no se publican en el repositorio.

### 10.3 Tiles

`generar-tiles.sh` ejecuta, dentro de la imagen fijada:

```sh
valhalla_build_config \
  --mjolnir-tile-dir /data/valhalla_tiles \
  --mjolnir-tile-extract /data/valhalla_tiles.tar \
  --mjolnir-concurrency 2 --logging-type std_err > /data/valhalla.json
valhalla_build_tiles -c /data/valhalla.json /data/aguascalientes.osm.pbf
valhalla_build_extract -c /data/valhalla.json -O -v
```

| Métrica | Medición en este equipo |
|---|---|
| Tiles | `valhalla_tiles/` 28 065 664 bytes (31 archivos) |
| Tar | `valhalla_tiles.tar` 28 078 080 bytes |
| Tiempo de construcción | ~4–5 min: 256 s el script completo; 278 s la medición de `valhalla_build_tiles` |
| RAM máxima del proceso | 195 156 KB (~190 MiB) |
| Entorno | Docker Desktop Windows, VM 3.7 GiB, 8 vCPU |

Los tiles se construyen por defecto para todos los perfiles del motor; Trekko
usa `auto`, `pedestrian` y `bicycle`. `valhalla.json` no se versiona: lo genera
el script y el servicio lo lee de `/data/valhalla.json`. Si falta la config o el
tar, el contenedor no arranca (ver §10.6).

Para regenerar tras cambiar el extracto:

```sh
sh infra/valhalla/descargar-extracto.sh   # descarga/recorta y actualiza extracto.json
sh infra/valhalla/generar-tiles.sh
docker compose -f infra/docker/docker-compose.dev.yml restart valhalla
```

`osm-YYYY-MM-DD` identifica la versión de red. Al actualizar el extracto hay que
cambiar `version_red` (el script lo toma de la fecha UTC o de `VERSION_RED`) y,
en OLA-3-B2, volver a calcular los traslados con el nuevo valor.

### 10.4 Pruebas realizadas (2026-12-10)

Se ejecutaron desde un contenedor efímero unido a la red interna, resolviendo
`http://valhalla:8002`; en desarrollo también se comprobó
`http://127.0.0.1:8002` desde el host. En producción no hay puerto publicado.
Ruta de prueba:
**Plaza Principal de Calvillo** `21.8455, -102.7192` → **Presa La Codorniz**
`21.9997, -102.6675` (coordenadas reales de `docs/datos/piloto/pois.csv`).

| Prueba | Resultado |
|---|---|
| `GET /status` | `200`; `"version":"3.9.3"`, `tileset_last_modified` del tar actual |
| Ruta `auto` | **22.123 km / 22.3 min** |
| Ruta `pedestrian` | **20.679 km / 243.4 min** |
| Ruta `bicycle` | **21.929 km / 74.5 min** |
| Matriz `auto` 2×2 | Calvillo→Codorniz 22.12 km/22.3 min; Calvillo→Túneles 108.40 km/84.5 min; Asientos→Codorniz 120.46 km/95.3 min; Asientos→Túneles 0.36 km/0.8 min |
| Matriz `auto` 10×10 (cobertura) | 100 celdas; las 90 fuera de la diagonal devuelven tiempo > 0 (máx. 122.39 km) |

Reproducción:

```sh
sh infra/valhalla/verificar.sh
# En el VPS: RED=trekko_interna sh infra/valhalla/verificar.sh
```

El script imprime `/status`, las tres rutas y la matriz; las peticiones están en
`infra/valhalla/pruebas/*.json` y el resumen lo calcula `pruebas/resumen.py`.
La matriz 10×10 se ejecutó aparte con `matriz-10x10-auto.json`.

### 10.5 Red interna y consumo desde la API

- En producción el servicio **no publica** `8002` (se comprueba con
  `HostConfig.PortBindings` = `{}`). En desarrollo se publica **solo** en
  loopback: `docker port trekko-valhalla-dev` muestra `127.0.0.1:8002` y el
  binding nunca es `0.0.0.0`.
- Dentro de Compose se llega por `http://valhalla:8002`. En producción, la API
  y el worker viven en `trekko_interna`; Nginx no enruta Valhalla.
- **Desarrollo:** el API corre en el host (`pnpm start:dev`), que no resuelve el
  alias de Compose; por eso el compose de dev publica `127.0.0.1:8002:8002` y el
  worker de B2 usa `http://127.0.0.1:8002`. Es un binding de loopback: no se
  expone en `0.0.0.0` ni a la LAN. Dentro de la red de Compose sigue disponible
  `http://valhalla:8002`.
- **Producción:** no hay `ports`; la API y el worker usan `http://valhalla:8002`
  dentro de `trekko_interna` y Nginx no enruta Valhalla.
- Límites por defecto del motor (config generada): `max_matrix_location_pairs`
  = 2500 por perfil y `max_matrix_distance` = 400 km (`auto`) / 200 km
  (`pedestrian`, `bicycle`). El worker debe pedir matrices por lotes (p. ej.
  50×50) y respetar esas cotas.

### 10.6 Troubleshooting

| Síntoma | Causa / solución |
|---|---|
| El contenedor reinicia en bucle | Falta `data/valhalla.json` o `data/valhalla_tiles.tar`: corre `generar-tiles.sh`. |
| `unhealthy` | `docker compose … logs valhalla`; prueba `curl` desde otro contenedor de la red. |
| Rutas con datos viejos | Compara `tileset_last_modified` de `/status` con la fecha de `data/valhalla_tiles.tar`; regenera y reinicia. |
| `osmium extract` muere con `Cannot allocate memory` | Usa `--strategy simple` (lo hace el script) o recorta en una máquina con más RAM. |
| Error de mount en Git Bash | Los scripts usan `cygpath -m` + `MSYS_NO_PATHCONV=1`; no los ejecutes con el `bash` de WSL (no tiene Docker). |
| `read_only file system` en prod | El servicio no debe escribir en `/data`; regenera los tiles fuera del contenedor. |
| `apt-get` falla al recortar | El contenedor `debian:bookworm-slim` necesita red para instalar `osmium-tool`. |
| Avisos de `admin`/`timezone` al construir | Valhalla no usa esas bases para `route`/`matrix`; son opcionales. No afectan la aceptación. |
