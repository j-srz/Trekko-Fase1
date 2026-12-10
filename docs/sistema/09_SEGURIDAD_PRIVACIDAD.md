# 09 · Seguridad y privacidad

**Estado:** ✅ controles de Fase 1 · 🟡 privacidad parcial · ⬜ verificación de identidad y ARCO

---

## 1. Modelo de amenazas

| Activo | Amenaza | Control |
|---|---|---|
| Credenciales | Robo, fuerza bruta | bcrypt 12, rate limit, mensajes genéricos |
| Sesión | Robo de token, replay | Access 15 min, refresh rotatorio, SecureStore |
| Recursos ajenos | IDOR | Guards por rol + verificación de propiedad |
| Base de datos | Inyección | SQL parametrizado, ORM, validación |
| Webhook | Falsificación | HMAC-SHA256 del cuerpo crudo |
| Secretos | Fuga en repo | `.env` ignorado, gitleaks, variables de entorno |
| Disponibilidad | Abuso | Throttler global y por usuario |
| Datos personales | Uso indebido | Minimización, consentimiento, anonimización |

---

## 2. OWASP Top 10

| Categoría | Control en Trekko | Evidencia |
|---|---|---|
| A01 Control de acceso | Rol + propiedad; admin verificado en backend | `seguridad.e2e-spec.ts` |
| A02 Fallas criptográficas | bcrypt 12, refresh SHA-256, TLS en prod | Pruebas + compose |
| A03 Inyección | SQL parametrizado; filtros validados | Pruebas de inyección |
| A04 Diseño inseguro | Cupos, un voto, un check-in, idempotencia | Pruebas F1/F2 |
| A05 Configuración | Helmet, CORS restringido, Swagger off en prod | `main.ts`, compose |
| A06 Componentes | `pnpm audit` y versiones fijadas | CI / SEC-01 |
| A07 Autenticación | Tokens cortos, rotación, bloqueo de reutilización | `auth.e2e-spec.ts` |
| A08 Integridad | Webhook firmado, migraciones versionadas | BACK-05 |
| A09 Registro | `requestId`, auditoría, sin tokens en logs | `logger` |
| A10 SSRF | Sin URLs de usuario; host de pasarela fijo | Revisión |

---

## 3. Sesiones y criptografía

- Contraseñas: bcrypt costo 12.
- Refresh: opaco, 32 bytes, guardado como SHA-256; nunca en claro.
- Access: JWT HS256 con secreto de al menos 32 caracteres.
- El guard consulta la BD en cada petición: una suspensión surte efecto de inmediato.
- SecureStore en móvil; memoria en admin.
- No se registran contraseñas, tokens ni cuerpos sensibles.

---

## 4. Límites de peticiones

| Ámbito | Límite |
|---|---|
| Global | 100 req/min por IP |
| Login | 5/min por IP + correo |
| Sync | 30/min por usuario |
| Body | 1 MB |
| Sync | 100 operaciones por lote |
| Paginación | máximo 100 |

---

## 5. Base de datos

- Dos roles en producción: `trekko_owner` (migraciones) y `trekko_app` (runtime).
- `trekko_app` no es dueño del esquema.
- PostgreSQL no se publica fuera de la red interna.
- Consultas parametrizadas; SQL crudo solo en repositorios y migraciones.
- Respaldos cifrados; nunca se versionan.

---

## 6. Red y despliegue

- Nginx termina TLS; solo 80/443 expuestos (y 22 para administración).
- HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy` en Nginx.
- Helmet en la API sin duplicar HSTS.
- Contenedores no-root.
- Swagger deshabilitado en producción salvo bandera explícita.
- CORS con lista blanca; el comodín se rechaza.

---

## 7. Webhook de pasarela

- `POST /pagos/webhook` recibe el cuerpo crudo.
- Firma `X-Pasarela-Firma: sha256=<hex>` con `PASARELA_WEBHOOK_SECRET`.
- Comparación en tiempo constante.
- Sin secreto → 401.
- Cuerpo > 100 KB → 400.
- La idempotencia la da `referencia_pasarela` única.

---

## 8. Secretos

| Secreto | Dónde vive |
|---|---|
| `JWT_ACCESS_SECRET` | `.env` / gestor de secretos |
| `DATABASE_URL`, `MIGRATION_DATABASE_URL` | `.env` / orquestador |
| `PASARELA_ACCESS_TOKEN`, `PASARELA_WEBHOOK_SECRET` | `.env` / EAS/CI |
| `GOOGLE_MAPS_API_KEY` | `.env` móvil / EAS |
| `ADMIN_SEED_*` | Solo `.env` local |
| Firma de respaldos | Archivo fuera del repo |

`gitleaks` corre en CI; solo permite credenciales desechables de pruebas y placeholders.

---

## 9. Privacidad y datos personales

### Clasificación

| Dato | Clase | Tratamiento |
|---|---|---|
| Correo, nombre | Personal | Necesario para la cuenta |
| Contraseña | Secreto | Solo hash |
| Ubicación | Personal | Solo durante el uso; no se guarda el historial en F1 |
| Fotos de INE/pasaporte | Sensible | ⬜ Fase 2, cifrado y purga |
| Reseñas | Público | Con origen verificable |
| Datos agregados | Anonimizado | Umbral mínimo para terceros |

### Reglas

- Aviso de privacidad aceptado al registrarse y fecha registrada.
- Ubicación solo en primer plano.
- No se comparte ubicación con terceros.
- Las imágenes de identidad se eliminan o conservan el mínimo necesario (Fase 2).
- Los indicadores institucionales se agregan y anonimizan (Fase 2).

### Pendientes

- Aviso definitivo (hoy borrador `2026-11-24`).
- Términos y condiciones.
- Procedimiento ARCO dentro de la app.
- Borrado de cuenta y datos asociados.
- Registro de la versión del aviso aceptada.

---

## 10. Respaldos

- Copia diaria cifrada AES-256-CBC/PBKDF2.
- Retención de 7 días.
- Prueba de restauración mensual en base temporal y comparación de conteos.
- Scripts: `infra/scripts/backup.sh`, `restore-test.sh`.
- El cron es manual del host; ⬜ falta automatizarlo y monitorearlo.

---

## 11. Registro y auditoría

- Cada petición lleva `requestId`.
- Se registran intentos fallidos de login y acciones administrativas.
- No se registran contraseñas, tokens ni parámetros sensibles.
- TypeORM no imprime parámetros.
- ⬜ Monitoreo de disponibilidad y alertas productivas.

---

## 12. Respuesta a incidentes

1. Revocar refresh tokens de la cuenta afectada.
2. Rotar secretos (`JWT_ACCESS_SECRET`, pasarela, BD).
3. Revisar logs por `requestId`.
4. Restaurar respaldo si hay corrupción.
5. Documentar el incidente y la causa.
6. Comunicar según obligación legal.
