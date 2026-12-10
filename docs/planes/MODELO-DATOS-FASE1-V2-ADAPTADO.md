# Modelo de datos Fase 1 v2 — adaptación al repositorio

**Estado:** propuesta técnica; correcciones del 2026-12-09 aprobadas
**Fecha:** 2026-12-09
**Base:** `01_trekko_schema.sql`, `02_catalogos.sql`, `03_ejemplos_mockups.sql` y `Trekko_Modelo_de_Datos_Fase1.md`
**Documento de ruta:** [`CONTINUIDAD-TREKKO-2026-12-09.md`](./CONTINUIDAD-TREKKO-2026-12-09.md)

> **Correcciones vigentes:** este documento se complementa con `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`. `ficha.tipo` se amplía a `lugar`, `evento`, `actividad` y `servicio`; se agregan `prestador`, `servicio`, `actividad`, `tarifa`, `duracion_observada`, `aporte`, contacto con herencia y autoría de rutas.

---

## 0. Advertencia: no ejecutar los SQL tal cual

`01_trekko_schema.sql` es un esquema *greenfield*. Contiene:

```sql
CREATE TABLE usuario (...);      -- 7 columnas
CREATE TABLE negocio (...);      -- plan embebido
CREATE TABLE municipio (...);    -- clave_inegi, geom
CREATE TABLE poi (...);          -- subtipo de ficha
CREATE TABLE ruta (...);
CREATE TABLE itinerario (...);
```

En `trekko_dev` / `trekko_test` esas tablas **ya existen** con otro diseño. Ejecutarlo produce errores de “relation already exists” y, si se forzara, destruiría auth, suscripciones, seeds, contratos, la caché móvil y las pruebas.

`02_catalogos.sql` tampoco es ejecutable sobre el esquema actual: `categoria` no tiene `parent_id`, `tipo_ficha` ni `orden`, y `tipo_gasto` es `NOT NULL` sin default.

**Regla:** este documento se implementa con migraciones incrementales de TypeORM, no con los `.sql` de referencia.

---

## 1. Principios de la adaptación

1. **Conservar lo aprobado:** `usuario`, `refresh_token`, `negocio`, `suscripcion`, `sync_operacion` y los enums no se tocan.
2. **Aditivo primero:** cada ola agrega columnas/tablas; ninguna ola elimina una columna en la misma versión en que deja de usarse.
3. **Compatibilidad de lectura:** durante una versión conviven la fuente vieja y la nueva (por ejemplo `poi.horario` y `poi_horario`), con una prueba de paridad.
4. **Un dueño por regla:** el generador y la selección viven en `packages/itinerario-core` (TS). SQL solo aporta geo, horarios y agregados.
5. **Reversible:** cada migración tiene `down` real, salvo los datos que sea imposible reconstruir (las calificaciones inventadas).
6. **Honestidad:** ningún dato sintético puede presentarse como real. `es_ejemplo` y `origen = 'semilla'` son obligatorios desde la Ola 1.

---

## 2. Línea base del repo

| Tabla | Columnas actuales | Destino |
|---|---|---|
| `usuario` | id, nombre, correo, hash_password, proveedor_auth, proveedor_id, roles[], modo_activo, reputacion, puntos, perfil_verificado, estado, acepto_aviso_en, fecha_registro, updated_at | **Se conserva** |
| `refresh_token` | id, usuario_id, familia_id, token_hash, expira_en, usado_en, revocado_en, creado_en, ip, user_agent | **Se conserva** |
| `negocio` | id, propietario_id, nombre, categoria_id, contacto, verificado, creado_por, timestamps | **Se conserva**; el `plan` sigue en `suscripcion` |
| `suscripcion` | id, negocio_id, plan, estado, vigencias, monto, enlace_pago, referencia, created_at | **Se conserva** |
| `municipio` | id, clave (slug del destino), nombre, es_pueblo_magico, centroide | **Se amplía** |
| `categoria` | id, slug, nombre, tipo_gasto, icono | **Se amplía** |
| `poi` | id, nombre, descripcion, categoria_id, municipio_id, ubicacion, direccion, costo_promedio, duracion_visita_min, horario jsonb, contacto jsonb, fotos[], negocio_id, destacado, punto_seguro, calificacion_promedio, num_resenas, puntuacion_visible, verificado_en_campo, activo, timestamps | **Se amplía y luego se parte en ficha + poi** |
| `ruta` | id, autor_id, tipo, estado, titulo, descripcion, municipio_id, costo_estimado, duracion_min, usos, guardados, publicada_en, timestamps | **Se conserva**; luego `titulo → nombre`, `municipio → destino` |
| `ruta_poi` | ruta_id, poi_id, orden, duracion_visita_min | **Renombre a `ruta_parada`** en Ola 2 |
| `itinerario` | id, usuario_id, titulo, municipio_id, fecha_viaje, presupuesto_mxn, duracion_solicitada_min, intereses[], parametros jsonb, costo_total, duracion_total_min, desglose jsonb, advertencias jsonb, origen_ruta_id, op_id, timestamps, deleted_at | **Se amplía**; `parametros` se conserva como snapshot |
| `itinerario_parada` | itinerario_id, dia, orden, poi_id, hora_llegada, duracion_visita_min, costo, traslado_km, traslado_min, traslado_costo | **Se amplía** |
| `sync_operacion` | op_id, usuario_id, tipo, estado, resultado, motivo_rechazo, ocurrido_en, recibido_en | **Se conserva** |

**Estado de datos (2026-12-09):** 509 POIs, 0 con contacto, 497 con reseñas, 0 verificados en campo, 509 con fotos Picsum, 0 negocios, 0 suscripciones.

---

## 3. Qué se conserva, qué se adapta y qué se descarta

| Elemento del modelo | Acción | Ola |
|---|---|---|
| `usuario` del modelo | **Descartar**; usar el real | — |
| `negocio.plan` | **Descartar**; usar `suscripcion` | — |
| `municipio.clave_inegi`, `estado`, `geom` | **Agregar** | 1 |
| `destino` | **Agregar** y poblar | 1 |
| `poi.telefono`, `whatsapp`, `es_ejemplo`, `punto_ruteo`, `tipo_acceso` | **Agregar** | 1 |
| `media` | **Agregar** (con `poi_id` temporal) | 1 |
| `poi_horario`, `poi_horario_excepcion` | **Agregar** y migrar el JSON | 1 |
| `categoria` jerárquica | **Agregar columnas** y mapa de slugs | 1 |
| `ficha`, `poi` subtipo | **Adoptar** con migración controlada | 2 |
| `evento`, `evento_horario`, `evento_actividad` | **Adoptar** si se aprueba | 2 |
| `etiqueta`, `amenidad`, `ficha_etiqueta`, `ficha_amenidad`, `info_seccion`, `ficha_relacion` | **Adoptar** | 2 |
| `publicador` | **Adoptar** (simplificado) | 2 |
| `criterio`, `categoria_criterio`, `resena`, `resena_criterio`, `ficha_criterio_resumen` | **Adoptar** si reseñas entran a F1 | 2 |
| `check_in`, `favorito` | **Adoptar** | 2 |
| `ruta_parada` | **Renombrar** desde `ruta_poi` | 2 |
| `traslado`, `config_generador` | **Adoptar** | 3 |
| `itinerario` normalizado | **Ampliar**; no borrar `parametros` | 3 |
| Vistas y funciones SQL | **Subconjunto**: `v_poi_mapa`, `v_traslados_faltantes`, `pois_cercanos`, `poi_abierto_en`, `recalcular_calificacion` | 1–3 |
| `candidatos_itinerario`, `ficha_disponible_en` | **No duplicar**: el generador ya vive en TS | 3 |

---

## 4. Modelo adaptado por tablas

### 4.1 Ola 1 — Geografía, contacto y honestidad

#### `municipio` (ampliar)

```sql
ALTER TABLE municipio
  ADD COLUMN clave_inegi char(5) UNIQUE,
  ADD COLUMN estado text NOT NULL DEFAULT 'Aguascalientes',
  ADD COLUMN geom geometry(MultiPolygon, 4326);
```

- `clave` actual contiene el slug del destino (`aguascalientes`, `calvillo`, …), **no** la clave INEGI. No se puede derivar: hay que capturarla.
- Backfill: `01001` Aguascalientes, `01002` Asientos, `01003` Calvillo, `01007` Rincón de Romos, `01008` San José de Gracia.
- **Corrección al insumo:** `02_catalogos.sql` asigna Pabellón de Hidalgo a `01006` (Pabellón de Arteaga). Es incorrecto: Pabellón de Hidalgo es delegación de **Rincón de Romos** (`01007`). No copiar esa fila; verificarla contra INEGI antes de sembrar.
- `geom` queda opcional; no se inventan límites.

#### `destino` (nueva)

```sql
CREATE TABLE destino (
  id smallserial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  nombre text NOT NULL,
  municipio_id smallint NOT NULL REFERENCES municipio(id),
  es_pueblo_magico boolean NOT NULL DEFAULT false,
  centro geometry(Point, 4326) NOT NULL,
  zoom_mapa smallint NOT NULL DEFAULT 14
);
```

- Corrige el error de fondo: **Real de Asientos** es destino del municipio de **Asientos** y **Pabellón de Hidalgo** del municipio de **Rincón de Romos** (`01007`), no de Pabellón de Arteaga.
- Backfill: 5 filas con los centroides actuales de `municipio.centroide`.

#### `poi` (ampliar)

```sql
ALTER TABLE poi
  ADD COLUMN destino_id smallint REFERENCES destino(id),
  ADD COLUMN es_ejemplo boolean NOT NULL DEFAULT false,
  ADD COLUMN telefono text,
  ADD COLUMN whatsapp text,
  ADD COLUMN sitio_web text,
  ADD COLUMN punto_ruteo geometry(Point, 4326),
  ADD COLUMN tipo_acceso text NOT NULL DEFAULT 'pavimentado'
    CHECK (tipo_acceso IN ('pavimentado','terraceria','solo_4x4','peatonal')),
  ADD COLUMN minutos_extra_acceso smallint NOT NULL DEFAULT 0,
  ADD COLUMN ubicacion_fuente text NOT NULL DEFAULT 'manual'
    CHECK (ubicacion_fuente IN ('gps_campo','geocodificador','manual','importado')),
  ADD COLUMN ubicacion_precision_m smallint,
  ADD COLUMN google_place_id text,
  ADD COLUMN osm_id bigint;
```

Reglas de la migración:

- `destino_id` se llena desde el municipio correspondiente y luego se vuelve `NOT NULL` cuando los 5 destinos existan.
- `es_ejemplo = true` para las 509 filas existentes (todas son sintéticas).
- `telefono`/`whatsapp`: se pueblan desde `contacto->>'telefono'` si existe; hoy está vacío.
- **Reset de reputación:** `num_resenas = 0`, `calificacion_promedio = NULL`, `puntuacion_visible = NULL`. No se restauran en `down`: son inventadas.
- `contacto` y `fotos` se conservan durante la transición.

#### `media` (nueva, temporal con `poi_id`)

```sql
CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poi_id uuid REFERENCES poi(id) ON DELETE CASCADE,
  ficha_id uuid,                          -- se usa desde la Ola 2
  resena_id uuid,
  url text NOT NULL,
  miniatura_url text,
  alt text,
  credito text,
  orden smallint NOT NULL DEFAULT 0,
  es_portada boolean NOT NULL DEFAULT false,
  creado_en timestamptz NOT NULL DEFAULT now(),
  CHECK (poi_id IS NOT NULL OR ficha_id IS NOT NULL)
);
```

- Backfill: una fila por elemento de `poi.fotos`, `es_portada` en la primera.
- En Ola 2, `media.poi_id` se migra a `ficha_id` y se elimina la columna temporal.

#### `poi_horario` y `poi_horario_excepcion` (nuevas)

Se copian del modelo tal cual (día ISO 1–7, `orden`, `cerrado`, `abierto_24h`, `abre`, `cierra`). La migración convierte el JSON:

- Día con `[]` → una fila `cerrado = true`.
- `[["00:00","24:00"]]` → `abierto_24h = true`.
- Varios rangos → varias filas con `orden` 1..n.
- `excepciones` → filas en `poi_horario_excepcion`.

Durante una versión se mantiene `poi.horario` y una prueba de paridad compara ambas lecturas.

#### `categoria` (ampliar)

```sql
ALTER TABLE categoria
  ADD COLUMN parent_id smallint REFERENCES categoria(id),
  ADD COLUMN tipo_ficha text NOT NULL DEFAULT 'lugar'
    CHECK (tipo_ficha IN ('lugar','evento','actividad','servicio')),
  ADD COLUMN rol_itinerario text
    CHECK (rol_itinerario IN ('atractivo','comida','hospedaje','compras','actividad','servicio')),
  ADD COLUMN duracion_visita_sugerida_min smallint,
  ADD COLUMN costo_default numeric(10,2),
  ADD COLUMN orden smallint NOT NULL DEFAULT 0;
```

Mapa de equivalencias (los IDs actuales no se tocan):

| Slug actual | Raíz nueva | Subcategoría sugerida |
|---|---|---|
| `restaurante` | `gastronomia` | `restaurante-mariscos` o genérica |
| `hospedaje` | `hospedaje` | — |
| `artesania` | `artesanias` | — |
| `atractivo` | `patrimonio` | `espacio-publico` o `mirador` según el POI |
| `aventura` | `aventura` | `parque-ecoturistico` cuando aplique |
| `guia` | `guias-servicios` | — |

`tipo_gasto` se conserva y las categorías nuevas lo reciben con un valor compatible (`otro` si no hay mejor).

---

### 4.2 Ola 2 — `ficha`, prestador, servicios, tarifas, reseñas y favoritos

Aprobado el 2026-12-09 (reseñas y prestador en F1). Es la parte más delicada.

#### Estrategia de migración de `poi` a `ficha`

1. Crear `ficha` y `ficha_id_tipo_uk`.
2. Crear `poi_nuevo` con `ficha_id` PK y las columnas de dirección/ruteo.
3. Copiar cada `poi` a `ficha` (`tipo = 'poi'`, mismo UUID) y a `poi_nuevo`.
4. Renombrar: `poi` → `poi_legacy`, `poi_nuevo` → `poi`.
5. Repuntar FKs (`media`, `ruta_poi`, `itinerario_parada`).
6. Crear la vista `v_poi_api` con la forma antigua para lecturas de transición.
7. Adaptar repositorios y DTOs; retirar la vista en la Ola 4.

No hacer `ALTER TABLE poi RENAME` sin tabla temporal: las FKs y los índices se pierden o apuntan mal.

#### Tablas nuevas

- `ficha`: supertipo con nombre, descripción, categoría, destino, publicador, precios, duración, contacto, calificación, estado, `es_ejemplo`, `eliminado_en`. Tipos: `lugar`, `evento`, `actividad`, `servicio`.
- `prestador`: persona/empresa que ofrece servicios; contacto, idiomas, verificación.
- `servicio`: oferta del prestador; `lugar_id` o `punto_encuentro`; `area_cobertura` solo para móviles; `tipo` incluye `renta`.
- `actividad`: autoguiada o con prestador; `lugar_id`, `servicio_id` o `sendero`.
- `tarifa`: varios boletos por ficha (adulto, niño, estudiante…), con `es_base`.
- `evento`: `ficha_id`, `poi_id`, vigencia, frecuencia, edición anterior.
- `evento_horario`, `evento_actividad`.
- `etiqueta`, `ficha_etiqueta`, `amenidad`, `ficha_amenidad`, `info_seccion`, `ficha_relacion`.
- `publicador` (simplificado: institución, negocio, usuario, equipo).
- `criterio`, `categoria_criterio`, `check_in`, `resena`, `resena_criterio`, `ficha_criterio_resumen`, `favorito`.
- `duracion_observada`, `aporte`.
- `ruta_parada` (rename de `ruta_poi`; `poi_id` → `ficha_id`).
- `ruta.ruta_origen_id`, `version`, `es_derivada`, `atribucion`.

#### Reglas de integridad

- `check_in.op_id` único (idempotencia offline).
- `resena.check_in_id` único y `CHECK (origen = 'semilla' OR check_in_id IS NOT NULL)`.
- Un evento hereda la ubicación de su `poi_id`; no tiene coordenadas propias.
- `recalcular_calificacion` es la única vía de actualizar `calificacion_ponderada`.
- Contacto: precedencia `ficha → negocio → prestador`.
- `servicio` exige `lugar_id` o `punto_encuentro`; `area_cobertura` solo si es móvil.
- La renta es `servicio.clase = 'renta'` y `modalidad = 'en_sitio'`.
- `tarifa.es_base` define el precio que usa el generador.
- Copiar y modificar una ruta crea una nueva con `ruta_origen_id` y `atribucion`; la original no cambia.
- `duracion_observada` se recalcula desde check-ins y aportes; el cliente no lo edita.

---

### 4.3 Ola 3 — Ruteo y generador

#### `config_generador`

Se copian las 8 claves de `02_catalogos.sql` (`tarifa_km_mxn`, `factor_duracion_ruteo`, `buffer_parada_min`, etc.). La tarifa del PDF es $5/km; la propuesta usa $3/km: **decidir** antes de sembrar.

#### `traslado`

Se copia del modelo, con una salvedad: si la Ola 2 no se hizo, `origen_id`/`destino_id` referencian `poi.id`; si se hizo, `poi.ficha_id`. Elegir una sola y documentarlo.

- Worker por lotes que lee `v_traslados_faltantes` y consulta OSRM.
- Trigger `poi_geo_cambio` que marca obsoletos los traslados.
- Respaldo `traslado_estimado_min` (línea recta × 1.35 ÷ 40 km/h).

#### `itinerario` (ampliar)

Agregar: `destino_id`, `personas`, `hora_inicio`, `modo_transporte`, `origen`, `origen_nombre`, `regreso_al_origen`, `distancia_total_m`, `num_dias`, `generado_por`.

Conservar `parametros` con la `ItinerarioPropuesta` completa: es el snapshot que permite el round-trip offline de E-13. No eliminarlo.

#### `itinerario_parada` (ampliar)

Agregar: `salida`, `traslado_m`, `traslado_polyline`, `nota`. Renombrar `traslado_km` → `traslado_m` con backfill `× 1000`.

---

## 5. Mapeo campo a campo (POI actual → modelo)

| Actual | Modelo | Tratamiento |
|---|---|---|
| `poi.id` | `ficha.id` + `poi.ficha_id` | Mismo UUID |
| `poi.nombre` | `ficha.nombre` | Directo |
| `poi.descripcion` | `ficha.descripcion` | Directo |
| `poi.categoria_id` | `ficha.categoria_id` | Directo |
| `poi.municipio_id` | `poi.municipio_id` | Directo |
| — | `ficha.destino_id` | Desde el municipio/destino |
| `poi.ubicacion` | `poi.ubicacion` | Directo |
| `poi.direccion` (texto) | `poi.calle/num/colonia/zona/localidad/referencias` | Parseo best-effort; conservar `direccion` para mostrar |
| `poi.costo_promedio` | `ficha.precio_min` y `precio_max` | `min = max = costo`; luego editar |
| `poi.duracion_visita_min` | `ficha.duracion_visita_min` | Directo |
| `poi.horario` (jsonb) | `poi_horario` + excepciones | Migrar y comparar |
| `poi.contacto` (jsonb) | `ficha.telefono/whatsapp/sitio_web` | Proyectar y conservar el JSON una versión |
| `poi.fotos[]` | `media` | Una fila por foto |
| `poi.destacado` | `ficha` (agregar) | No existe en el modelo; conservar |
| `poi.punto_seguro` | `poi` o `ficha` | No existe en el modelo; conservar |
| `poi.calificacion_promedio` | `ficha.calificacion` | Reset y luego recalcular |
| `poi.num_resenas` | `ficha.num_resenas` | Reset a 0 |
| `poi.puntuacion_visible` | `ficha.calificacion_ponderada` | Reset a `NULL` |
| `poi.verificado_en_campo` | `poi` o `ficha` | Conservar; es la evidencia de campo |
| `poi.activo` | `ficha.estado` + `eliminado_en` | Mapear `activo=false` → `oculto` |

### Rutas e itinerarios

| Actual | Modelo |
|---|---|
| `ruta.titulo` | `ruta.nombre` (rename) |
| `ruta.municipio_id` | `ruta.destino_id` |
| `ruta_poi` | `ruta_parada` |
| `itinerario.titulo` | `itinerario.nombre` |
| `itinerario.municipio_id` | `itinerario.destino_id` |
| `itinerario.fecha_viaje` | `itinerario.fecha` |
| `itinerario.presupuesto_mxn` | `itinerario.presupuesto` |
| `itinerario.duracion_solicitada_min` | `itinerario.duracion_max_min` |
| `itinerario_parada.poi_id` | `itinerario_parada.ficha_id` |
| `itinerario_parada.hora_llegada` | `llegada` |
| `itinerario_parada.traslado_km` | `traslado_m` |

---

## 6. Orden de migraciones

Nombres `<epoch-ms>-PascalCase.ts`; el epoch se genera al implementar.

| # | Migración | Contenido | `down` |
|---|---|---|---|
| 1 | `DestinosContactoYHonestidad` | `municipio` + `destino` + `poi` + reset de reputación | Elimina columnas/tabla; **no** restaura calificaciones |
| 2 | `HorariosYMedia` | `poi_horario`, excepciones, `media`, backfill | Elimina tablas; conserva `poi.horario`/`fotos` |
| 3 | `CategoriasJerarquicas` | columnas de `categoria`, `etiqueta`, `amenidad`, `criterio`, `categoria_criterio` | Elimina columnas y catálogos |
| 4 | `PrestadorServiciosTarifas` | `prestador`, `servicio`, `actividad`, `tarifa`, `duracion_observada`, `aporte` | Elimina tablas |
| 5 | `FichaEventosResenas` | `ficha`, `poi` subtipo, eventos, reseñas, favoritos, `ruta_parada` | Reversible solo con respaldo previo |
| 6 | `TrasladosYGenerador` | `config_generador`, `traslado`, columnas de itinerario | Elimina tablas/columnas; conserva datos de itinerario |

**Regla:** la 4 exige respaldo y ventana de mantenimiento; las demás son en caliente.

---

## 7. Impacto en contratos y API

- `PoiResumen`: agregar `esEjemplo`, `destinoId`; `puntuacionVisible` pasa a `null` cuando no hay reseñas. `enlaces` se arma desde `telefono`/`whatsapp`.
- `PoiDetalle`: agregar `esEjemplo`, `media`, `horarios` normalizados; conservar `contacto` por compatibilidad.
- `CategoriaRef`: agregar `parentId`, `rolItinerario`.
- `Itinerario`: agregar `personas`, `modoTransporte`, `origen`, `numDias`; conservar `parametros`.
- `RutaDetalle`: `paradas[].poiId` sigue siendo el id público; internamente `ficha_id`.
- `/sync` (E-10): incluir `esEjemplo`, `destinoId` y `media`; el cliente avanza la marca igual.
- Errores nuevos: `DATO_EJEMPLO_NO_EDITABLE` solo si se decide bloquear la edición de filas de ejemplo.

**Compatibilidad:** todos los cambios son aditivos salvo el reset de calificaciones, que es intencional.

---

## 8. Impacto en el móvil

- WatermelonDB sube a **v3**:
  - `pois`: `es_ejemplo`, `destino_id`.
  - nuevas: `media`, `poi_horarios` (o se mantiene `horario_json` una versión).
  - `itinerarios`: `personas`, `modo_transporte`, `distancia_total_m`.
- UI:
  - Badge “Datos de ejemplo”.
  - La tarjeta ya oculta la calificación con `puntuacionVisible = null`; no hace falta rediseño.
  - Los botones de contacto aparecen solos cuando `enlaces` llega con datos.
- Pruebas: actualizar `fakes-catalogo`, snapshots de `PoiTarjeta` y el fixture de paridad.

---

## 9. Impacto en seeds

1. `seeds/data/destinos.csv` con los 5 destinos y su `clave_inegi`.
2. `seeds/pois` deja de inventar 100 por municipio. Nueva estructura:
   - `reales.csv`: 30–50 POIs verificables con contacto, foto y fuente.
   - `generados`: solo si se necesitan para volumen, con `es_ejemplo = true`.
3. Prohibido `picsum.photos`: usar foto real o dejar `media` vacío (“Sin fotos aún”).
4. `rutas-originals` debe usar `destino_id`, no `municipio_id`.

---

## 10. Pruebas y criterios de aceptación

### Ola 1

- [ ] 0 filas con `num_resenas > 0`.
- [ ] 100 % de POIs con `es_ejemplo` definido.
- [ ] ≥ 30 POIs con `telefono` o `whatsapp` y `es_ejemplo = false`.
- [ ] 5 destinos y `poi.destino_id` sin nulos.
- [ ] Paridad horario JSON vs `poi_horario` en una muestra de 100 POIs.
- [ ] `up → down → up` limpio en dev y test.
- [ ] API, móvil y admin con typecheck/lint/pruebas/build en verde.

### Ola 2 (si se aprueba)

- [ ] Ningún evento sin `poi_id`; ninguna reseña verificada sin `check_in`.
- [ ] `recalcular_calificacion` reproduce la fórmula del PDF §5.3.
- [ ] `ruta_parada` conserva el orden diferible.
- [ ] El esquema local v3 migra desde v2 sin pérdida.

### Ola 3

- [ ] Generador p95 < 3 s leyendo `traslado`.
- [ ] Itinerario guardado se dibuja sin conexión con `traslado_polyline`.
- [ ] Worker idempotente y reanudable.

---

## 11. Fuera de alcance

- Reemplazar `usuario`, `negocio`, `suscripcion` o `refresh_token`.
- Sustituir el generador TS por `candidatos_itinerario` en SQL.
- Copiar literalmente `01_trekko_schema.sql`.
- Activar eventos, reseñas o favoritos sin aprobación humana.
- Cambiar la tarifa de $5/km del PDF sin decisión registrada.

---

## 12. Preguntas abiertas

1. ¿La tarifa es $5/km (PDF) o $3/km (modelo)?
2. ¿`destacado` y `punto_seguro` viven en `ficha` o en `poi`?
3. ¿Se conserva `direccion` en texto además de la estructurada?
4. ¿`intereses` del itinerario siguen siendo slugs o pasan a `etiqueta.id`?
5. ¿Las filas `es_ejemplo` se pueden editar desde el admin?
6. ¿El panel admin necesita `destino` y `es_ejemplo` en filtros?
7. ¿Se adopta `publicador` o se usa `negocio`/`usuario` directamente?

---

## 13. Checklist de arranque

- [ ] Aprobar D1–D9 del documento de continuidad.
- [ ] Respaldar `trekko_dev`.
- [ ] Crear rama `step/DB-05` (o el ID que se decida) desde `main` limpio.
- [ ] Implementar la migración 1 y su e2e.
- [ ] Ajustar seeds y contratos.
- [ ] Actualizar `docs/DECISIONES.md`, `MODIFICACIONES.md` y `docs/PROGRESO.md`.
- [ ] No tocar migraciones ya aplicadas.
