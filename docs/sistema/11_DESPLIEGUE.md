# 11 · Despliegue

**Estado:** ✅ artefactos listos · 🔴 nunca ejecutado en un servidor real

---

## 1. Entornos

| Entorno | Uso | Datos |
|---|---|---|
| Local | Desarrollo y pruebas | `trekko_dev` vacía + perfiles |
| CI | Pruebas automatizadas | `trekko_test` efímera |
| Staging | Validación con TLS autofirmado | Datos reales acotados |
| Producción | Piloto | Solo datos reales |

---

## 2. Contenedores

| Servicio | Imagen | Notas |
|---|---|---|
| `db` | `postgis/postgis:17-3.7` | No publica 5432; red interna |
| `api` | Dockerfile multi-etapa | Usuario no-root |
| `nginx` | Nginx | Único que expone 80/443 |
| `certbot` | Certbot | Renovación TLS |
| `interna` | Red interna | — |

### Arranque de la API

`infra/docker/entrypoint.api.sh`:

1. Espera a la base.
2. Corre migraciones con `MIGRATION_DATABASE_URL` (rol `trekko_owner`).
3. Arranca con `DATABASE_URL` (rol `trekko_app`).

Esto separa el rol que migra del que opera.

---

## 3. Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `NODE_ENV` | Sí | `development`/`test`/`production` |
| `PORT` | No | 3000 por defecto |
| `DATABASE_URL` | Sí | Rol de aplicación |
| `MIGRATION_DATABASE_URL` | Prod | Rol dueño del esquema |
| `TEST_DATABASE_URL` | Test | Solo pruebas |
| `JWT_ACCESS_SECRET` | Sí | ≥ 32 caracteres |
| `JWT_ACCESS_TTL` | No | 900 s |
| `REFRESH_TTL_DAYS` | No | 30 |
| `BCRYPT_COST` | No | 12 |
| `CORS_ORIGINS` | Sí | Lista separada por comas |
| `THROTTLE_TTL` / `THROTTLE_LIMIT` | No | 60000 / 100 |
| `LOGIN_THROTTLE_LIMIT` | No | 5 |
| `SWAGGER_ENABLED` | No | `false` en producción |
| `ITINERARIO_TARIFA_KM` | No | 5 |
| `ITINERARIO_VELOCIDAD_KMH` | No | 40 |
| `ITINERARIO_FACTOR_RUTA` | No | 1.3 |
| `POI_BBOX_MIN_LAT…MAX_LNG` | Prod | Obligatorias; extensión de Aguascalientes |
| `PASARELA` | No | `mercadopago` o `stub` |
| `PASARELA_ACCESS_TOKEN` | Prod | — |
| `PASARELA_WEBHOOK_SECRET` | Prod | Sin él, webhook 401 |
| `ADMIN_SEED_CORREO` / `PASSWORD` | Local | Nunca en repo |
| `VITE_API_URL` | Admin | Origen del API |
| `EXPO_PUBLIC_API_URL` | Móvil | URL pública |
| `GOOGLE_MAPS_API_KEY` | Móvil | Sin ella, Android no pinta teselas |

`infra/docker/.env` y `.env.prod.example` documentan las de Compose. Los `POI_BBOX_*` son obligatorios (`:?`) porque Compose pierde el signo en valores negativos con `${VAR:--102.8}`.

---

## 4. Nginx y TLS

- Plantilla `infra/nginx/trekko.conf` con `${DOMAIN}`.
- HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Certificados con Certbot.
- Se monta un `default.conf` vacío para que el de la imagen no capture `localhost` en staging.
- Helmet en la API no duplica HSTS.

---

## 5. CI

`.github/workflows/ci.yml` tiene 4 jobs:

| Job | Qué hace |
|---|---|
| `api` | Contratos + núcleo, typecheck, lint, lint:arch, test, build |
| `mobile` | Contratos + núcleo, typecheck, lint, test, `expo export` |
| `admin` | Typecheck, lint, test, build |
| `docker` | Build de imagen, audit, gitleaks |

- `pnpm audit --prod --audit-level high`.
- `gitleaks` escanea el historial.
- La CI **nunca se ha ejecutado**: no hay remoto.

---

## 6. CD

`.github/workflows/deploy.yml`:

- Se dispara con `workflow_run` solo si CI terminó en verde sobre `main`.
- Publica imagen en GHCR.
- Firma con cosign.
- Despliega por SSH.
- Rollback si falla.
- Requiere `VPS_*` y `docker login ghcr.io` si el paquete es privado.

**No ejecutado**: no hay VPS ni remoto.

---

## 7. Respaldos

| Aspecto | Práctica |
|---|---|
| Frecuencia | Diaria |
| Cifrado | AES-256-CBC/PBKDF2 |
| Retención | 7 días |
| Restauración | Prueba mensual en BD temporal |
| Scripts | `infra/scripts/backup.sh`, `restore-test.sh` |
| Cron | Manual del host; ⬜ automatizar |

---

## 8. Monitoreo

- `GET /health` responde liveness.
- Logs con `requestId`.
- ⬜ No hay monitoreo de disponibilidad, alertas ni tablero.
- ⬜ No se mide el 99 % de disponibilidad.

---

## 9. Runbooks

### Desplegar

```bash
docker compose -f infra/docker/docker-compose.prod.yml pull
docker compose -f infra/docker/docker-compose.prod.yml up -d
docker compose -f infra/docker/docker-compose.prod.yml ps
curl -f https://$DOMAIN/health
```

### Revertir

```bash
docker compose -f infra/docker/docker-compose.prod.yml down
docker compose -f infra/docker/docker-compose.prod.yml up -d <imagen-anterior>
```

### Restaurar

```bash
./infra/scripts/restore-test.sh <respaldo>
# Verificar conteos antes de tocar producción
```

### Rotar secretos

1. Generar nuevo `JWT_ACCESS_SECRET`.
2. Reiniciar API (invalida access tokens; los refresh siguen).
3. Rotar credenciales de pasarela y BD.
4. Actualizar `.env` y reiniciar.

---

## 10. Checklist de primer despliegue

- [ ] Dominio y DNS.
- [ ] `infra/docker/.env` con `POI_BBOX_*` y secretos.
- [ ] Certificado TLS.
- [ ] Roles `trekko_owner`/`trekko_app`.
- [ ] Migraciones aplicadas.
- [ ] `GET /health` 200.
- [ ] CORS del panel admin.
- [ ] Respaldo inicial y prueba de restauración.
- [ ] Monitoreo externo.
- [ ] `SWAGGER_ENABLED=false`.

---

## 11. Pendientes

1. Crear remoto y ejecutar CI.
2. Construir y publicar imagen.
3. Provisionar VPS y DNS.
4. Automatizar respaldos y monitoreo.
5. Configurar EAS para el móvil.
6. Definir dominio y certificados reales.
