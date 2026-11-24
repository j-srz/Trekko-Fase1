# Reporte OWASP Top 10 — Corte H2 (QA-01)

**CORTE:** H2 · **FECHA:** 2026-11-24 · **RAMA:** `step/BACK-07` (base `baf5ff3` + cambios de BACK-07)
**ENTORNO:** Windows 11 + Docker Desktop 29.9.1 (Compose v5.6.0), Node 24.22.0, pnpm 10.34.9, PostgreSQL 17.12 + PostGIS 3.7.0.
**RESUMEN:** 10 categorías revisadas · **0 hallazgos críticos** · **0 hallazgos altos** · 1 dependencia moderada conocida (`glob`, aviso de disponibilidad) · 6 puntos de infraestructura pendientes de VPS (sin impacto de código).

## Tabla de resultados

| ID | Categoría | Resultado | Evidencia | Severidad si ✘ |
|---|---|---|---|---|
| A01 | Control de acceso | ✔ | `apps/api/test/seguridad.e2e-spec.ts`: explorador → 403 en 8 rutas `/admin/*`; sin token → 401; `PATCH /negocios/:id` ajeno → 404; `/perfil` solo devuelve el usuario del token | — |
| A02 | Fallas criptográficas | ✔ | bcrypt `$2b$12$` en BD; refresh guardado como sha256 de 64 hex; `gitleaks` sin hallazgos; TLS 1.2/1.3 únicamente | — |
| A03 | Inyección | ✔ | Payloads SQL en `categoria`, `orden`, `lat`, `lng`, `municipioId` → 400 `DATOS_INVALIDOS`; tabla `poi` intacta; SQL solo en `repositories/` (excepción documentada: `SELECT 1` del health) | — |
| A04 | Diseño inseguro | ✔ | `radioM=99`, `lat=91`, `limit=51` → 400; 6.º login mismo IP+correo → 429; throttle global activo | — |
| A05 | Configuración incorrecta | ✔ | `/docs` → 404 con `NODE_ENV=production`; helmet (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`); CORS solo refleja `CORS_ORIGINS`; sin `X-Powered-By`; errores sin stack; 5432/3000 cerrados en el host | — |
| A06 | Componentes vulnerables | ✔ | `pnpm audit --prod --audit-level high` → 0 high/critical (4 moderate de `glob`); gate autoverificado con `lodash@4.17.20` → exit 1; versiones exactas en los `package.json` | — |
| A07 | Fallas de autenticación | ✔ | Correo inexistente y contraseña incorrecta → mismo 401 `CREDENCIALES_INVALIDAS` y mensaje; access expirado → 401 `TOKEN_EXPIRADO`; refresh reutilizado revoca familia (suite BACK-02) | — |
| A08 | Integridad | ✔ / pendiente CI | Webhook con firma ausente/inválida → 401 y no crea suscripción; `migrations` versionadas (≥2 filas); `deploy.yml` firma la imagen con cosign keyless (sin ejecutar: no hay remoto/VPS) | — (pendiente de ejecución real) |
| A09 | Registro y monitoreo | ✔ | `AuditoriaInterceptor`: login fallido con `requestId`, IP y hash del correo (sin PII); acciones `/admin/*` con `usuarioId` y `requestId`; `TypeOrmLoggerRedactado` no registra parámetros; Pino redacta Authorization/cookies/contraseña/refresh/firma | — |
| A10 | SSRF | ✔ | Única salida HTTP: `fetch` a `https://api.mercadopago.com` fijo; proveedor desconocido aborta el arranque; el adaptador sin token falla sin red | — |

## Comandos y evidencia

### Pruebas automatizadas de seguridad

```powershell
corepack pnpm --filter api exec jest --runInBand test/seguridad.e2e-spec.ts
# Test Suites: 1 passed, 1 total
# Tests:       26 passed, 26 total
```

Cubre A01, A02, A03, A04, A05, A07, A08, A09 y A10. A06 se cubre con el gate de CI y A02 con gitleaks/TLS.

### Dependencias (A06)

```powershell
corepack pnpm audit --prod --audit-level high
# 4 vulnerabilities found
# Severity: 4 moderate
# (0 high / 0 critical)
```

Las 4 moderadas son `glob@10.5.0` (vía `typeorm`, uso de migraciones/CLI, no expuesto a entrada de usuario) y `glob@13.0.6` (vía el stack de pruebas de `expo-router` en mobile). El aviso es de disponibilidad (cancelación de `AbortSignal`), no de confidencialidad/integridad.

Gate de aceptación (falla con high simulada):

```powershell
sh infra/scripts/verificar-gate-audit.sh
# Ejecutando pnpm audit --prod --audit-level high contra lodash@4.17.20 ...
# OK: el gate falla (exit 1) con una dependencia high simulada.
# Severity: 2 moderate | 2 high
```

### Secretos (A02)

```powershell
docker run --rm -v "${PWD}:/repo" zricethezav/gitleaks:latest `
  detect --source /repo --config /repo/infra/gitleaks.toml --no-banner
# 73 commits scanned
# no leaks found
```

La configuración `infra/gitleaks.toml` solo excluye credenciales desechables de pruebas (`apps/api/test/*.e2e-spec.ts`) y placeholders de `.env.example`; un secreto real en cualquier otro archivo sigue fallando.

### TLS (A02/A05)

```powershell
docker run --rm --network trekko_interna drwetter/testssl.sh --quiet --protocols https://nginx
# SSLv2 not offered (OK)
# SSLv3 not offered (OK)
# TLS 1.1 not offered
# TLS 1.2 offered (OK)
# TLS 1.3 offered (OK)
# ALPN/HTTP2 h2, http/1.1
```

Certificado autofirmado de staging (`infra/scripts/generar-certificado-staging.sh`). En producción se sustituye por Let's Encrypt (ver `infra/README.md`); la configuración es la misma.

### Puertos (A05)

```powershell
sh infra/scripts/verificar-puertos.sh
# Contenedor nginx: 80 open, 443 open, 22 closed, 3000 closed, 5432 closed
# Host: 22 closed, 80 open, 443 open, 3000 closed, 5432 closed
```

El escaneo del host se repitió con la BD de desarrollo detenida. En el VPS el 22 debe estar abierto (SSH por llave) y el firewall solo permite 22/80/443.

### Compose de producción y hardening

```powershell
docker compose -f infra/docker/docker-compose.prod.yml up -d --build
curl.exe -sk -o NUL -w "%{http_code}`n" https://localhost/health   # 200
curl.exe -s  -o NUL -w "%{http_code} %{redirect_url}`n" http://localhost/health # 301 https://localhost/health
curl.exe -sk -o NUL -w "%{http_code}`n" https://localhost/docs     # 404 (Swagger off en prod)
docker inspect trekko-api-prod --format '{{.State.Health.Status}}'  # healthy
```

Cabeceras observadas en `/health` a través de Nginx: `Strict-Transport-Security`, `Content-Security-Policy`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, `Server: nginx` sin versión y **sin** `X-Powered-By`.

Rol de BD de aplicación (mínimo privilegio):

```sql
-- como trekko_app
CREATE TABLE prueba_ddl(x int);  -- ERROR: permission denied for schema public
SELECT count(*) FROM migrations; -- 2 (permitido)
```

### Swagger (A05)

```text
NODE_ENV=development + SWAGGER_ENABLED=true:
  /docs → 200
  components.securitySchemes → {"bearer":{"scheme":"bearer","bearerFormat":"JWT","type":"http"}}
  rutas documentadas → 21
NODE_ENV=production (compose real):
  /docs → 404
```

### SSR F/SSRF y SQL (A03/A10)

- `fetch(` en `apps/api/src`: solo `mercadopago.adapter.ts` con `HOST_MERCADO_PAGO = https://api.mercadopago.com`.
- `PASARELA` desconocida → `Error: PASARELA desconocida` (no acepta URLs).
- `.query(`/SQL fuera de `repositories/`: únicamente el `SELECT 1` del health, documentado en BACK-01; el resto son comentarios. Las consultas de negocio usan parámetros `$1`, `$2`… en `repositories/`.

## Hallazgos abiertos

| ID | Hallazgo | Severidad | Estado / recomendación |
|---|---|---|---|
| OWASP-01 | `glob` moderado (CVE-2026-118773, disponibilidad) vía `typeorm` y stack de pruebas mobile | Media | Aceptado en F1; no procesa rutas de usuario. Revisar al actualizar TypeORM/Expo. |
| OWASP-02 | TLS/Let's Encrypt, nmap del VPS y monitor de uptime externo no ejecutados (no hay VPS/dominio) | — | Procedimiento en `infra/README.md`; repetir en el despliegue real. |
| OWASP-03 | Imagen firmada con cosign definida en `deploy.yml`, CI/CD sin ejecutar (repo sin remoto) | — | Ejecutar al publicar el repositorio y registrar la evidencia. |
| OWASP-04 | Firma oficial de Mercado Pago (`x-signature`) pendiente de credenciales/manifiesto | — | HMAC genérico aprobado en F1 (B0105-08); integrar en operación. |

**DECISIÓN PROPUESTA:** APROBADO para el corte H2 local, sin hallazgos críticos ni altos abiertos. Los puntos OWASP-02/03/04 son operativos y no bloquean el código de BACK-07.
