# 07 · Offline y sincronización

**Estado:** ✅ implementado · 🟡 validación en dispositivo pendiente

---

## 1. Principios

1. La app lee primero de la base local; nunca espera a la red para pintar.
2. El servidor es la fuente de verdad; la cola local es la intención del usuario.
3. Toda operación repetible lleva `opId` (UUID v4) y el servidor la aplica una sola vez.
4. El catálogo se sincroniza por delta; los itinerarios y rutas se guardan con snapshot.
5. Sin red, se permite generar itinerarios localmente con el mismo núcleo que el servidor.

---

## 2. Base local (WatermelonDB)

**Versión actual del esquema:** 3
**Tablas:** 9

| Tabla | Propósito | Notas |
|---|---|---|
| `municipios` | Catálogo | `clave`, nombre, pueblo mágico, centroide |
| `categorias` | Catálogo | `slug`, nombre, `tipo_gasto`, icono |
| `pois` | Resumen + detalle cacheado | `actualizado_en`, `es_ejemplo`, `destino_id`, `contacto_origen`, contacto/horario/fotos JSON, `activo` |
| `rutas` | Rutas publicadas | `tipo`, `estado`, título, descripción |
| `ruta_paradas` | Paradas de ruta | nombre, categoría, costo |
| `itinerarios` | Itinerarios locales | `op_id`, `servidor_id`, `estado_sync`, `motivo_rechazo` |
| `itinerario_paradas` | Paradas | día, orden, tiempos, costos |
| `cola_sync` | Operaciones pendientes | `opId`, tipo, datos, estado, intentos |
| `meta_sync` | Marcas | última sync de POIs y global |

- El `id` local del itinerario **es** el `opId` de `cola_sync`.
- Toda escritura pasa por `database.write`.
- Las suscripciones se cancelan al desmontar cada hook.
- `PoiLocalRepo.guardarResumen` y `guardarDetalle` actualizan/crean sin tocar `actualizado_en` (esa marca es del delta).
- La migración v2→v3 es aditiva: añade `es_ejemplo`, `destino_id` y `contacto_origen`; no borra filas.

### Migraciones futuras: v4 en Ola 2/4

Agregar `media`, `servicios`, `actividades`, `tarifas`, `prestadores` y `duracion_observada` cuando la API deje de enviar esos datos como JSON. Los aportes y reseñas se encolan como operaciones con `opId`.

---

## 3. Protocolo de sincronización

### 3.1 Pull de catálogo

```text
GET /pois?actualizadoDesde=<marca>&page=N&limit=50
```

- Se pagina hasta que `page * 50 >= total` o la página viene vacía.
- `activo = false` borra el POI local.
- Se avanza la marca con el máximo `actualizadoEn` recibido.
- Se guarda en `meta_sync` (`pois`).
- Las páginas se aplican en una transacción local.

### 3.2 Pull de rutas

```text
GET /rutas?page=N&limit=50
```

- Tope de 10 páginas (500 rutas) para evitar bucles.
- Se reemplaza la caché completa de rutas y paradas.
- Solo si el repositorio de rutas está inyectado.

### 3.3 Push de operaciones

```text
POST /sync { operaciones: [...hasta 100...] }
```

- Toma pendientes de `cola_sync`.
- Cada operación lleva `opId`, `tipo`, `ocurridoEn` y `datos`.
- El servidor abre una transacción por operación y reclama el `opId` con `ON CONFLICT DO NOTHING`.
- Respuestas:
  - `ok` → marcar `ok` y guardar `servidor_id` si aplica.
  - `duplicada` → marcar `ok` con el resultado original.
  - `rechazada` → marcar `rechazada` con `motivo`.
- Un fallo al actualizar el itinerario local no debe bloquear el resto del push.

### 3.4 Disparadores

- Al autenticar.
- Al recuperar señal (`NetInfo`).
- Manual desde la UI si hay error.

---

## 4. Reintentos y concurrencia

| Parámetro | Valor |
|---|---|
| Lote de pull | 50 |
| Lote de push | 100 |
| Páginas máximas de rutas | 10 |
| Backoff | exponencial, tope 5 min |
| Candado | un solo sync a la vez |
| Refresh de sesión | mutex, un solo `POST /auth/refresh` concurrente |

- Un `401 TOKEN_EXPIRADO` dispara refresh y reintenta una vez.
- `ErrorApi.statusCode === 0` = error local/reintentable.
- Los rechazos de negocio no se reintentan automáticamente.

---

## 5. Generación local de itinerarios

- `@trekko/itinerario-core` se compila y se usa igual en API y móvil.
- Paridad verificada con un fixture del servidor.
- Requiere que los POIs estén en caché.
- “Usar esta ruta” offline conserva el orden publicado y no incrementa `usos` ni `origenRutaId` hasta un uso online.
- El presupuesto y la duración se validan localmente antes de encolar.

---

## 6. Conflictos

| Caso | Resolución |
|---|---|
| Mismo itinerario editado en dos dispositivos | Gana la última escritura del servidor; el local se marca rechazado |
| POI desactivado | El delta con `activo=false` lo borra localmente |
| Ruta eliminada | El pull de rutas la quita |
| Operación duplicada | El servidor devuelve el resultado original |
| Reloj del dispositivo desfasado | `ocurridoEn` > 5 min se rechaza |

---

## 7. Purga y logout

Al cerrar sesión se eliminan:

- `itinerarios`
- `itinerario_paradas`
- `cola_sync`

Se conservan:

- `municipios`, `categorias`, `pois`
- `rutas`, `ruta_paradas`
- `meta_sync`

No ampliar la purga sin cambiar la decisión registrada.

---

## 8. Límites conocidos

- El cuerpo de `/sync` está limitado a 1 MB y 100 operaciones.
- El pull de POIs no tiene tope de páginas, pero sí `limit=50`; con 500 POIs son 10 páginas.
- WatermelonDB usa `jsi: false`; no se ha validado el JSI síncrono en RN 0.88.
- El flujo real de migración v1→v2 no se puede ejecutar en Jest (sin puente nativo); requiere device.
- La sincronización multi-dispositivo de itinerarios es limitada: “Mis itinerarios” lista lo local.

---

## 9. Pruebas

- `test/configurar-pruebas.ts` sustituye la base nativa por un doble.
- `test/helpers/fakes-sync.ts` simula el cliente y la cola.
- Se prueba: pull paginado, borrado por `activo=false`, push con `ok`/`rechazada`, reintentos, candado, captura de `itinerarioId`, cancelación de suscripciones.
- No se prueba el puente nativo de WatermelonDB en Jest.

---

## 10. Objetivo v2

- Delta de `ficha` con `actualizado_en`/`eliminado_en`.
- `media`, servicios, actividades y tarifas en la caché.
- `traslado_polyline` por parada para dibujar el itinerario completo sin red.
- Sincronización de reseñas, aportes y check-in con `op_id` único.
- `duracion_observada` viaja como dato agregado; el cliente no lo recalcula.
