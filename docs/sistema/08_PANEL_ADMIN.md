# 08 · Panel administrativo

**Estado:** 🟡 tramo parcial autorizado (WEB-01) · ⬜ reportes y afiliados

---

## 1. Propósito

Aplicación web interna para que el equipo opere el catálogo y las cuentas sin usar la app móvil ni Swagger. No es una versión web pública.

**Ubicación:** `apps/admin`
**Stack:** React + Vite + TypeScript
**Origen:** `VITE_API_URL` (sin secretos)
**Autenticación:** `POST /auth/login` con rol `admin`

---

## 2. Alcance actual

| Sección | Contenido | Estado |
|---|---|---|
| Resumen | Contadores de cuentas activas, POIs activos e itinerarios | ✅ |
| Cuentas | Listado paginado, búsqueda y filtro por estado | ✅ |
| Lugares | Listado paginado, búsqueda, activo/inactivo, activar u ocultar | ✅ |
| Itinerarios | Listado paginado de no eliminados, solo lectura | ✅ |
| Reportes | Revisar, validar y descartar | ⬜ BACK-11 |
| Negocios y suscripciones | Alta, activación, cancelación | ⬜ fuera del tramo |
| Analítica | Indicadores | ⬜ BACK-11 |

> El backend de negocios y suscripciones existe, pero el panel no tiene UI para ellos. Por ahora se operan por API/Swagger.

---

## 3. Autenticación

- Login con una cuenta `admin` existente.
- Tokens **solo en memoria**; no se guardan en `localStorage`, `sessionStorage` ni archivos.
- Al recargar la página se vuelve a iniciar sesión.
- `POST /auth/refresh` ante `TOKEN_EXPIRADO`, con un solo refresh concurrente.
- Logout con `POST /auth/logout`.
- No existe una cuenta `admin/1234` ni un bypass.

---

## 4. Comportamiento

- Los contadores se actualizan cada **10 segundos** solo si la pestaña está visible y hay sesión.
- Las tablas se recargan al abrirlas, cambiar filtros o pedir actualización; no se hace polling de tablas.
- Se cancelan solicitudes solapadas (`AbortController`).
- Los errores se muestran de forma explícita y no se ocultan datos obsoletos como si fueran actuales.
- Acciones destructivas (ocultar/reactivar POI) piden confirmación.

---

## 5. Definiciones de los contadores

| Contador | Definición |
|---|---|
| Cuentas activas | `usuario.estado = 'activa'` |
| POIs activos | `poi.activo = true` |
| Itinerarios | `itinerario.deleted_at IS NULL` |
| Reportes pendientes | `reporte.estado = 'abierto'` (⬜) |

No representan usuarios conectados ni presencia en línea.

---

## 6. Endpoints que consume

| Endpoint | Uso |
|---|---|
| `POST /auth/login` | Entrada |
| `POST /auth/refresh` | Renovación |
| `POST /auth/logout` | Salida |
| `GET /admin/usuarios` | Cuentas |
| `GET /admin/pois` | Lugares |
| `PATCH /admin/pois/:id` | Activar/ocultar |
| `GET /admin/itinerarios` | Itinerarios |

El rol se verifica en el backend; ocultar controles en la UI no es un control de seguridad.

---

## 7. Seguridad

- CORS restringido a `VITE_API_URL`/origen del panel.
- Sin credenciales hardcodeadas ni usuario de demostración.
- Tokens en memoria.
- El panel no modifica contraseñas ni aplica sanciones manualmente.
- Los errores de API se muestran sin filtrar detalles internos.

---

## 8. Build y despliegue

```powershell
corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

- Build estático en `apps/admin/dist`.
- Se sirve como aplicación separada; no se integra en Expo.
- CI incluye un job `admin`.

---

## 9. Pendientes

1. UI de prestadores: alta, verificación, servicios, tarifas y horarios.
2. Moderación de aportes y reseñas.
3. UI de negocios y suscripciones (alta, activación, cancelación, enlace de pago).
4. Reportes y sanciones cuando exista BACK-11.
5. Filtros por `destino`, `es_ejemplo`, `tipo` (lugar/servicio/actividad).
6. Confirmación y auditoría de acciones administrativas.
7. Pruebas de accesibilidad del panel.
