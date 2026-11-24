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
| `certbot` | `certbot/certbot` | ninguno | `trekko_interna` |

- La BD solo es alcanzable desde la red interna de Docker. Prohibido publicar
  `5432` (ni en `127.0.0.1` en producción).
- La API no publica puertos: Nginx es el único punto de entrada.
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
