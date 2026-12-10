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
| Resumen | Contadores de cuentas activas, POIs activos, itinerarios, prestadores, fichas y aportes pendientes | ✅ |
| Cuentas | Listado paginado, búsqueda y filtro por estado | ✅ |
| Prestadores | Listado paginado, búsqueda, filtro `verificado`/`estado`, verificar, quitar verificación, suspender y reactivar | ✅ OLA-2-B5 |
| Ofertas | Fichas (`lugar`/`servicio`/`actividad`/`evento`) con filtros por tipo, estado y `esEjemplo`; tarifas y moderación de reseñas | ✅ OLA-2-B5 |
| Aportes | Cola de moderación con filtro por estado; aprobar y rechazar (E-57) | ✅ OLA-2-B5 |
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
- Acciones destructivas (ocultar/reactivar POI, verificar/quitar verificación, suspender/reactivar prestador, ocultar reseña, moderar aporte) piden confirmación.
- En Prestadores la fila se reemplaza con la respuesta del `PATCH`, no con un valor supuesto en el cliente.
- En Ofertas la búsqueda se aplica a las filas de la página cargada, porque `GET /admin/fichas` no filtra por texto ni destino.
- En Ofertas, «Tarifas» consulta `GET /fichas/:id/tarifas` (público) y «Reseñas» consulta `GET /fichas/:id/resenas`, que solo devuelve las visibles; una reseña ocultada en la sesión se puede volver a mostrar, pero al recargar deja de aparecer hasta que exista un listado administrativo de ocultas.

---

## 5. Definiciones de los contadores

| Contador | Definición |
|---|---|
| Cuentas activas | `usuario.estado = 'activa'` |
| POIs activos | `poi.activo = true` |
| Itinerarios | `itinerario.deleted_at IS NULL` |
| Prestadores | Todos los `prestador`, verificados o no |
| Ofertas del catálogo | Todas las `ficha` (`lugar`, `servicio`, `actividad`, `evento`) |
| Aportes pendientes | `aporte.estado = 'pendiente'` |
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
| `GET /admin/prestadores` | Prestadores (lista y contador) |
| `PATCH /admin/prestadores/:id` | Verificar, quitar verificación, suspender o reactivar |
| `GET /admin/fichas` | Ofertas (lista y contador) |
| `GET /fichas/:id/tarifas` | Tarifas de una oferta |
| `GET /fichas/:id/resenas` | Reseñas visibles de una oferta |
| `PATCH /admin/resenas/:id` | Ocultar o mostrar una reseña |
| `GET /admin/aportes` | Aportes (cola y contador de pendientes) |
| `POST /admin/aportes/:id/moderar` | Aprobar o rechazar un aporte |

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

1. UI de negocios y suscripciones (alta, activación, cancelación, enlace de pago).
2. Reportes y sanciones cuando exista BACK-11.
3. Listado administrativo de reseñas ocultas (hoy `GET /fichas/:id/resenas` solo devuelve visibles) para poder mostrarlas después de recargar.
4. Búsqueda de fichas por texto/destino en el servidor (`GET /admin/fichas` no los filtra); hoy la búsqueda es local a la página.
5. Confirmación y auditoría de acciones administrativas.
6. Pruebas de accesibilidad del panel.
