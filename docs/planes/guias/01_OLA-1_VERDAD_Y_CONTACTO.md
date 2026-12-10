# Ola 1 · Verdad y contacto

**Rama:** `step/OLA-1`
**Duración:** 7–10 días de código
**Depende de:** Ola 0 cerrada (main limpio, CI verde)
**Habilita:** Ola 2
**Objetivo:** que el catálogo no mienta y que la propuesta de valor (contacto directo) sea posible.

---

## 1. Contexto obligatorio

Leer antes de escribir código:

- `docs/sistema/03_MODELO_DE_DATOS.md` (§3 actual, §4.1, §7 migraciones)
- `docs/planes/CORRECCIONES-MODELO-2026-12-09.md` (contacto, servicios, tarifas)
- `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md` (§4.1, §6)
- `docs/DECISIONES.md` (CAT-01…05, F0404, B0103)
- `AGENTS.md`

Estado de la base: **vacía**, solo 6 perfiles. No hay POIs, negocios, rutas ni catálogos.

---

## 2. Alcance

### Incluye

- `municipio.clave_inegi`, `municipio.estado`.
- Tabla `destino`.
- `poi.destino_id`, `es_ejemplo`, contacto y datos de ruteo.
- Reset de reseñas/calificaciones inventadas.
- `poi_horario` y `poi_horario_excepcion`.
- `media` (con `poi_id`; preparada para `ficha_id`).
- Contratos y API con `esEjemplo`/`destinoId`.
- Móvil: esquema v3, badge “Datos de ejemplo”, contacto y calificación nula.
- Seeds separados: perfiles, catálogos y demo.
- Pruebas y documentación.

### No incluye

- `ficha` como supertipo.
- Prestador, servicios, actividades, tarifas.
- Reseñas, aportes y favoritos.
- Valhalla y la matriz de traslados.
- Autoría/derivadas de rutas.

---

## 3. Bloques

| Bloque | Tema | Depende de |
|---|---|---|
| OLA-1-B1 | Migración 1: destinos, contacto y honestidad | — |
| OLA-1-B2 | Migración 2: horarios y media | B1 |
| OLA-1-B3 | Contratos, API y admin | B1, B2 |
| OLA-1-B4 | Móvil: esquema v3 y UI | B3 |
| OLA-1-B5 | Seeds, importación y verificación | B3 |
| OLA-1-B6 | Cierre, pruebas y documentación | B1–B5 |

---

## 4. OLA-1-B1 — Migración 1

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-DestinosContactoYHonestidad.ts` (nuevo)
- `apps/api/test/db-esquema-f1.e2e-spec.ts`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. `municipio`:
   - `clave_inegi char(5) UNIQUE`.
   - `estado text NOT NULL DEFAULT 'Aguascalientes'`.
2. `destino`:
   - `id smallserial PK`, `slug text UNIQUE`, `nombre text`, `municipio_id smallint FK`, `es_pueblo_magico boolean`, `centro geometry(Point,4326)`, `zoom_mapa smallint`.
3. `poi`:
   - `destino_id smallint FK`.
   - `es_ejemplo boolean NOT NULL DEFAULT false`.
   - `telefono text`, `whatsapp text`, `sitio_web text`.
   - `punto_ruteo geometry(Point,4326)`.
   - `tipo_acceso text NOT NULL DEFAULT 'pavimentado'` con CHECK.
   - `minutos_extra_acceso smallint NOT NULL DEFAULT 0`.
   - `ubicacion_fuente text NOT NULL DEFAULT 'manual'` con CHECK.
   - `ubicacion_precision_m smallint`.
   - `google_place_id text`, `osm_id bigint`.
4. Backfill:
   - Crear 5 destinos desde `municipio` (slug = `municipio.clave`, centro = `centroide`).
   - `poi.destino_id` desde su municipio.
   - `poi.es_ejemplo = true` para filas existentes (hoy no hay).
   - `poi.telefono/whatsapp/sitio_web` desde `contacto` JSON si existe.
   - `num_resenas = 0`, `calificacion_promedio = NULL`, `puntuacion_visible = NULL`.
5. `clave_inegi` por slug:

| Slug | Clave |
|---|---|
| `aguascalientes` | `01001` |
| `calvillo` | `01003` |
| `real-de-asientos` | `01002` |
| `san-jose-de-gracia` | `01008` |
| `pabellon-de-hidalgo` | `01007` (Rincón de Romos) |

6. `destino_id` pasa a `NOT NULL` después del backfill.
7. `down`:
   - Elimina columnas y tabla.
   - **No** restaura calificaciones inventadas; documentarlo.

### Aceptación

- [ ] `up → down → up` limpio en `trekko_test`.
- [ ] 5 destinos con `clave_inegi` correcta.
- [ ] `poi.destino_id` sin nulos.
- [ ] `es_ejemplo` definido en el 100 %.
- [ ] 0 filas con `num_resenas > 0`.

### Commit

`chore(db): agrega destinos, contacto y honestidad de datos`

---

## 5. OLA-1-B2 — Migración 2

### Archivos permitidos

- `apps/api/src/database/migrations/<epoch-ms>-HorariosYMedia.ts` (nuevo)
- `apps/api/test/catalogo.e2e-spec.ts`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Crear `poi_horario`:
   - `poi_id`, `dia_semana` (1–7), `orden`, `cerrado`, `abierto_24h`, `abre`, `cierra`.
   - PK `(poi_id, dia_semana, orden)`.
2. Crear `poi_horario_excepcion`:
   - `id`, `poi_id`, `fecha`, `cerrado`, `abierto_24h`, `abre`, `cierra`, `motivo`.
   - Unique `(poi_id, fecha)`.
3. Crear `media`:
   - `id`, `poi_id` (temporal), `ficha_id` (nullable, sin FK todavía), `url`, `miniatura_url`, `alt`, `credito`, `orden`, `es_portada`, `creado_en`.
   - CHECK: `poi_id IS NOT NULL OR ficha_id IS NOT NULL`.
4. Backfill desde `poi.horario`:
   - `[]` → fila `cerrado = true`.
   - `[["00:00","24:00"]]` → `abierto_24h = true`.
   - Varios rangos → filas con `orden`.
   - `excepciones` → filas de excepción.
5. Backfill desde `poi.fotos` → `media` (primera `es_portada`).
6. Conservar `poi.horario` y `poi.fotos` durante esta ola.
7. `down` elimina las tablas; no borra `poi.horario`/`fotos`.

### Aceptación

- [ ] Paridad entre `poi.horario` y `poi_horario` en una muestra.
- [ ] Una foto = una fila de `media`.
- [ ] `down` no pierde el JSON original.
- [ ] Pruebas e2e del catálogo siguen verdes.

### Commit

`chore(db): normaliza horarios y agrega media`

---

## 6. OLA-1-B3 — Contratos, API y admin

### Archivos permitidos

- `packages/contracts/src/tipos/pois.ts`
- `apps/api/src/modules/catalogo/**` (repositorios, servicios, DTOs, controladores)
- `apps/api/src/modules/catalogo/dto/*`
- `apps/api/test/catalogo.e2e-spec.ts`
- `apps/admin/src/App.tsx`
- `apps/admin/src/api.ts`
- `apps/admin/src/*.test.tsx`
- `docs/sistema/04_API_REST.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Contratos:
   - `PoiResumen`: `esEjemplo: boolean`, `destinoId: number`.
   - `PoiDetalle`: hereda; mantener `contacto`, `fotos`, `horario`.
   - No romper `PoiDelta`.
2. Repositorio:
   - Seleccionar `es_ejemplo`, `destino_id`, `telefono`, `whatsapp`, `sitio_web`.
   - `enlaces` desde columnas; fallback a `contacto` JSON.
   - `puntuacionVisible` puede ser `null`.
3. Servicios/DTOs:
   - Exponer `esEjemplo` y `destinoId`.
   - `contacto` se llena con las columnas (o JSON).
   - `resenas` sigue `{ total: 0, items: [] }`.
4. Delta E-10:
   - Incluir `esEjemplo` y `destinoId`.
5. Admin:
   - `PoiAdmin` con `esEjemplo` y `destinoId`.
   - Filtro `esEjemplo` y `destinoId` en `GET /admin/pois`.
   - Columna en la tabla.
6. Pruebas:
   - Contacto desde columna y desde negocio.
   - Rating `null` cuando no hay reseñas.
   - Delta con los campos nuevos.
   - Admin filtra por `esEjemplo`.

### Aceptación

- [ ] La API no cambia formas existentes; solo agrega campos.
- [ ] Un POI sin contacto no muestra botones.
- [ ] Un POI con `telefono`/`whatsapp` devuelve `enlaces`.
- [ ] `GET /pois` incluye los campos nuevos.
- [ ] Admin filtra y muestra `esEjemplo`.

### Commit

`feat(catalogo): expone contacto honesto y destino`

---

## 7. OLA-1-B4 — Móvil

### Archivos permitidos

- `apps/mobile/src/core/db/schema.ts`
- `apps/mobile/src/core/db/migraciones.ts`
- `apps/mobile/src/core/db/modelos/**`
- `apps/mobile/src/core/db/repositorios/poi-local.repo.ts`
- `apps/mobile/src/core/sync/sync.service.ts`
- `apps/mobile/src/core/sync/__tests__/**`
- `apps/mobile/src/features/catalogo/**`
- `apps/mobile/src/features/inicio/**`
- `apps/mobile/app/poi/[id].tsx`
- `apps/mobile/src/core/i18n/es.ts`
- `apps/mobile/test/**`
- `docs/sistema/06_APP_MOVIL.md`
- `docs/sistema/07_OFFLINE_SYNC.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Esquema local **v3**:
   - `pois`: `es_ejemplo`, `destino_id`.
   - Migración v2→v3 aditiva.
2. Modelo y repo:
   - Guardar/leer los campos nuevos.
   - `guardarResumen`/`guardarDetalle` sin tocar `actualizado_en`.
3. Sync:
   - Pull E-10 guarda `es_ejemplo` y `destino_id`.
4. UI:
   - Badge “Datos de ejemplo” cuando `esEjemplo`.
   - La tarjeta oculta la calificación si `puntuacionVisible` es `null` (ya ocurre).
   - Los botones de contacto aparecen con `enlaces`.
   - La ficha indica el origen del contacto (“lugar” o “negocio”).
   - No agregar tablas móviles de media/horarios: la API sigue devolviendo JSON en esta ola.
5. Pruebas:
   - Migración v3.
   - Badge.
   - Contacto visible/oculto.
   - Rating nulo.
   - Sync con campos nuevos.

### Aceptación

- [ ] WatermelonDB migra v2→v3 sin pérdida.
- [ ] Un POI con `esEjemplo` muestra badge.
- [ ] Un POI sin contacto no muestra botones.
- [ ] Un POI con contacto muestra WhatsApp/Llamar.
- [ ] Las pruebas de sync siguen verdes.

### Commit

`feat(movil): muestra datos honestos y contacto`

---

## 8. OLA-1-B5 — Seeds e importación

### Archivos permitidos

- `apps/api/src/database/seeds/**`
- `apps/api/package.json`
- `apps/api/src/cli/**`
- `docs/sistema/10_DATOS_SEEDS_OPERACION.md`
- `docs/DECISIONES.md`
- `MODIFICACIONES.md`

### Tareas

1. Separar seeds:
   - `seed:perfiles`: los 6 usuarios.
   - `seed:catalogos`: 5 municipios, 5 destinos, 6 categorías.
   - `seed:demo`: el catálogo sintético actual, siempre con `es_ejemplo = true`.
   - `seed:dev` deja de sembrar POIs por defecto.
2. Crear `data/destinos` con las claves INEGI correctas.
3. Actualizar el importador CSV:
   - Aceptar `destino_slug` o `clave_inegi`.
   - Seguir siendo transaccional e idempotente.
4. Documentar el flujo real:
   - catálogos → CSV real → importación → verificación.
5. Prohibir `picsum.photos` en datos reales.

### Aceptación

- [ ] `seed:perfiles` no duplica usuarios.
- [ ] `seed:catalogos` no duplica catálogos.
- [ ] `seed:dev` no crea POIs.
- [ ] `seed:demo` marca todo `es_ejemplo = true`.
- [ ] El CSV real entra y se puede verificar.

### Commit

`chore(seeds): separa perfiles, catálogos y demo`

---

## 9. OLA-1-B6 — Cierre

### Tareas

- [ ] Ejecutar la verificación completa.
- [ ] Revisar criterios de aceptación.
- [ ] Actualizar `docs/PROGRESO.md` y `docs/sistema/README.md`.
- [ ] Registrar decisiones.
- [ ] Reportar.

### Criterios de aceptación de la ola

- [ ] 0 reseñas/calificaciones sin origen.
- [ ] 100 % de POIs con `es_ejemplo`.
- [ ] 5 destinos y `poi.destino_id` sin nulos.
- [ ] Claves INEGI correctas.
- [ ] ≥ 30 POIs reales con contacto (si hay datos).
- [ ] Paridad horario JSON/tabla.
- [ ] API/móvil/admin verdes.
- [ ] `up → down → up` limpio.

---

## 10. Verificación

```powershell
corepack pnpm --filter api typecheck
corepack pnpm --filter api lint
corepack pnpm --filter api lint:arch
corepack pnpm --filter api test
corepack pnpm --filter api build

corepack pnpm --filter mobile typecheck
corepack pnpm --filter mobile lint
corepack pnpm --filter mobile test
corepack pnpm --filter mobile exec expo export

corepack pnpm --filter admin typecheck
corepack pnpm --filter admin test
corepack pnpm --filter admin build
```

---

## 11. Bloqueos y reglas de parada

Detenerse y preguntar si:

- Una migración exige editar una ya aplicada.
- El backfill de horarios produce datos ambiguos o JSON inválido.
- Hay un POI con un municipio fuera de los 5 destinos.
- El contacto de un POI no se puede resolver (lugar/negocio).
- Un archivo necesario está fuera de los permitidos.
- Se necesita un dato real que no existe.
- Una prueba existente falla por un cambio de contrato no previsto.

No inventar POIs, teléfonos, coordenadas ni fotos.

---

## 12. Reporte

Usar el formato de `README.md` §6 e incluir:

- Migraciones creadas.
- Conteos antes/después.
- Evidencia de paridad horario.
- Capturas o pruebas de contacto/badge.
- Pendientes de datos reales.
