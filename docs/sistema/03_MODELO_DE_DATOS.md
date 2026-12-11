# 03 · Modelo de datos

**Estado:** ✅ esquema Fase 1 + Ola 1 migrado · 🟡 modelo v2 objetivo por olas · ✅ piloto cargado

---

> **Esquema real generado desde la base:** [`ESQUEMA_ACTUAL.md`](./ESQUEMA_ACTUAL.md) — 32 tablas con columnas, tipos, PK/FK, checks e índices al cierre de Ola 4.

## 1. Convenciones

- Tablas y columnas en `snake_case`, plural/singular según el esquema existente.
- Llaves primarias `uuid` con `gen_random_uuid()` salvo catálogos (`smallserial`).
- Geometrías en SRID 4326 (lon/lat).
- Fechas y horas en `timestamptz`; horas de negocio en `time` local (`America/Mexico_City`).
- Borrado lógico con `eliminado_en`/`deleted_at` donde la sincronización lo necesita.
- `created_at`/`updated_at` con trigger `set_updated_at()`.
- Migraciones TypeORM con SQL crudo, nombre `<epoch-ms>-PascalCase.ts`; nunca se edita una migración aplicada.

---

## 2. Enums actuales

```sql
rol_usuario        ('explorador','creador','anfitrion','institucional','admin')
estado_cuenta      ('activa','suspendida','bloqueada')
tipo_ruta          ('original','comunitaria')
estado_ruta        ('borrador','validada','publicada')
plan_suscripcion   ('gratuito','premium')
estado_suscripcion ('pendiente','activa','vencida','cancelada')
```

`tipo_gasto` de categoría y `estado` de `sync_operacion` son `text` con `CHECK`, no enums.

---

## 3. Esquema actual (Fase 1 implementada)

### 3.1 `municipio`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | smallserial PK | — |
| `clave` | text unique | **Hoy guarda el slug del destino**, no la clave INEGI |
| `nombre` | text | — |
| `es_pueblo_magico` | boolean | — |
| `centroide` | geometry(Point,4326) | Centro de mapa |

### 3.2 `categoria`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | smallserial PK | — |
| `slug` | text unique | `restaurante`, `hospedaje`, `artesania`, `atractivo`, `aventura`, `guia` |
| `nombre` | text | — |
| `tipo_gasto` | text | `comida`, `hospedaje`, `acceso`, `compra`, `actividad`, `otro` |
| `icono` | text | — |

### 3.3 `usuario`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | — |
| `nombre` | varchar(80) | — |
| `correo` | citext unique | — |
| `hash_password` | text | bcrypt; nulo si auth social |
| `proveedor_auth` | text | `local`, `google`, `apple` |
| `proveedor_id` | text | — |
| `roles` | rol_usuario[] | mínimo `explorador` |
| `modo_activo` | rol_usuario | debe estar en `roles` |
| `reputacion` | numeric(3,2) | 0–5 |
| `puntos` | integer | ≥ 0 |
| `perfil_verificado` | boolean | Fase 2 |
| `estado` | estado_cuenta | activa/suspendida/bloqueada |
| `acepto_aviso_en` | timestamptz | consentimiento |
| `fecha_registro` | timestamptz | — |
| `updated_at` | timestamptz | trigger |

Índice único `(proveedor_auth, proveedor_id)` cuando no es nulo.

### 3.4 `refresh_token`

`id`, `usuario_id`, `familia_id`, `token_hash` unique, `expira_en`, `usado_en`, `revocado_en`, `creado_en`, `ip`, `user_agent`. Índices por usuario y familia.

### 3.5 `negocio`

`id`, `propietario_id` (nullable), `nombre` varchar(120), `categoria_id`, `contacto` jsonb, `verificado`, `creado_por`, timestamps.

En v2 se agrega `prestador_id` para separar la persona/empresa (`prestador`) del establecimiento (`negocio`).

### 3.6 `suscripcion`

`id`, `negocio_id`, `plan`, `estado`, `vigencia_inicio`, `vigencia_fin`, `monto_mxn` (default 200), `enlace_pago`, `referencia_pasarela`, `created_at`.

- Índice único parcial: una sola suscripción `activa` por negocio.
- `referencia_pasarela` única cuando no es nula.

### 3.7 `poi`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | — |
| `nombre` | varchar(150) | — |
| `descripcion` | text | — |
| `categoria_id` | smallint FK | — |
| `municipio_id` | smallint FK | — |
| `ubicacion` | geometry(Point,4326) | obligatoria |
| `direccion` | text | — |
| `costo_promedio` | numeric(10,2) | ≥ 0 |
| `duracion_visita_min` | smallint | > 0 |
| ~~`horario`~~ | — | **Retirado en OLA-4**; usar `poi_horario`/`poi_horario_excepcion` |
| ~~`contacto`~~ | — | **Retirado en OLA-4**; usar las columnas de `ficha` |
| ~~`fotos`~~ | — | **Retirado en OLA-4**; usar `media` |
| `negocio_id` | uuid FK | nullable |
| `destacado` | boolean | lo controla la suscripción |
| `punto_seguro` | boolean | — |
| `calificacion_promedio` | numeric(3,2) | — |
| `num_resenas` | integer | — |
| `puntuacion_visible` | numeric(3,2) | promedio ponderado |
| `verificado_en_campo` | boolean | — |
| `activo` | boolean | borrado lógico de negocio |
| `created_at`/`updated_at` | timestamptz | trigger |

Índices: GiST en `ubicacion` y en `(ubicacion::geography)`, categoría, municipio, `updated_at`, negocio y GIN trigram en nombre.

### 3.8 `ruta`

`id`, `autor_id`, `tipo`, `estado`, `titulo` varchar(120), `descripcion`, `municipio_id`, `costo_estimado`, `duracion_min`, `usos`, `guardados`, `publicada_en`, timestamps.

### 3.9 `ruta_poi`

`ruta_id`, `poi_id`, `orden`, `duracion_visita_min`. PK `(ruta_id, poi_id)`; `uq_ruta_poi_orden` es **DEFERRABLE INITIALLY DEFERRED** para reordenar en transacción.

### 3.10 `itinerario`

`id`, `usuario_id`, `titulo`, `municipio_id`, `fecha_viaje`, `presupuesto_mxn`, `duracion_solicitada_min`, `intereses` text[], `parametros` jsonb (snapshot completo), `costo_total`, `duracion_total_min`, `desglose` jsonb, `advertencias` jsonb, `origen_ruta_id`, `op_id`, timestamps, `deleted_at`.

Índice único parcial `(usuario_id, op_id)`.

### 3.11 `itinerario_parada`

`itinerario_id`, `dia`, `orden`, `poi_id`, `hora_llegada`, `duracion_visita_min`, `costo`, `traslado_min`, `traslado_costo`, `traslado_m`, `traslado_polyline`, `salida`, `nota`. PK `(itinerario_id, dia, orden)`. `traslado_km` se retiró en OLA-4.

### 3.12 `sync_operacion`

`op_id` PK, `usuario_id`, `tipo`, `estado` (`ok`/`rechazada`), `resultado` jsonb, `motivo_rechazo`, `ocurrido_en`, `recibido_en`.

---

> **Corrección 2026-12-09:** `ficha.tipo` se amplía a `lugar`, `evento`, `actividad` y `servicio`. El `poi` actual se interpreta como `lugar`; se agregan `servicio` (guías, tours, rentas), `actividad` (pescar, caminar, tirolesa) y `sendero` (actividad con trazo). Ver `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`.

## 4. Modelo v2 objetivo

> Adopción por olas. Ver `docs/planes/MODELO-DATOS-FASE1-V2-ADAPTADO.md` para el mapeo y las migraciones.

### 4.1 Geografía y catálogos

#### `municipio` (ampliar)

Agregar `clave_inegi char(5)` único, `estado text` y `geom geometry(MultiPolygon,4326)` opcional.

Claves correctas: `01001` Aguascalientes, `01002` Asientos, `01003` Calvillo, `01007` Rincón de Romos, `01008` San José de Gracia.

> Pabellón de Hidalgo pertenece a **Rincón de Romos**, no a Pabellón de Arteaga. El `02_catalogos.sql` original trae ese error.

#### `destino` (nueva)

`id`, `slug` único, `nombre`, `municipio_id`, `es_pueblo_magico`, `centro geometry(Point,4326)`, `zoom_mapa`.

Separa el destino turístico del municipio administrativo.

#### `categoria` (ampliar)

Agregar `parent_id`, `tipo_ficha` (`lugar`/`evento`/`actividad`/`servicio`), `rol_itinerario`, `duracion_visita_sugerida_min`, `costo_default`, `orden`. Conservar `tipo_gasto`.

Mapa de slugs actuales → raíz nueva:

| Actual | Nueva |
|---|---|
| `restaurante` | `gastronomia` |
| `hospedaje` | `hospedaje` |
| `artesania` | `artesanias` |
| `atractivo` | `patrimonio` / `espacio-publico` / `mirador` |
| `aventura` | `aventura` |
| `guia` | `guias-servicios` |

#### `etiqueta`, `amenidad`, `criterio`, `categoria_criterio`

Catálogos de chips, amenidades y criterios de calificación. `categoria_criterio` define los 3 criterios por categoría raíz.

### 4.2 Ficha (supertipo)

#### `ficha`

`id`, `tipo` (`lugar`/`evento`/`actividad`/`servicio`), `slug` único, `nombre`, `subtitulo`, `descripcion_corta`, `descripcion`, `categoria_id`, `destino_id`, `publicador_id`, `es_gratis`, `precio_min`, `precio_max`, `unidad_precio`, `precio_nota`, `costo_estimado` (generado), `duracion_visita_min`, `duracion_visita_max`, `puntuacion_base`, `telefono`, `whatsapp`, `sitio_web`, `instagram`, `calificacion`, `calificacion_ponderada`, `num_resenas`, `estado`, `es_ejemplo`, `creado_en`, `actualizado_en`, `eliminado_en`.

- `UNIQUE (id, tipo)` permite FKs compuestas.
- `estado`: `borrador`, `en_revision`, `publicado`, `oculto`.
- `es_ejemplo`: obligatorio para no presentar datos sintéticos como reales.

#### `poi` / `lugar` (subtipo)

`ficha_id` PK, `tipo = 'poi'`, `negocio_id`, dirección estructurada (`calle`, `num_exterior`, `num_interior`, `colonia`, `zona`, `localidad`, `codigo_postal`, `municipio_id`, `referencias`), `ubicacion`, `ubicacion_fuente`, `ubicacion_precision_m`, `google_place_id`, `osm_id`, `punto_ruteo`, `tipo_acceso`, `minutos_extra_acceso`, `horario_confirmado`, `horario_nota`.

#### `poi_horario` y `poi_horario_excepcion`

Día ISO 1–7, `orden` para horario partido, `cerrado`, `abierto_24h`, `abre`, `cierra`. Excepciones por fecha con motivo.

#### `evento`, `evento_horario`, `evento_actividad`

`evento`: `ficha_id`, `poi_id` (lugar), `fecha_inicio`, `fecha_fin`, `frecuencia`, `descripcion_horario`, `edicion_anterior_id`. No tiene geometría propia: hereda la del POI.

`evento_actividad`: programa con fechas, horas, lugar y orden.

### 4.3 Contenido y reputación

| Tabla | Propósito |
|---|---|
| `media` | Galería; sin filas = “Sin fotos aún” |
| `ficha_etiqueta` | Chips “Acerca de” |
| `ficha_amenidad` | Amenidades con `valor` y `confirmada` |
| `info_seccion` | Bloques de texto largos |
| `ficha_relacion` | “También te puede interesar” |
| `publicador` | “Agregado por” / “Organizado por” |
| `check_in` | Visita verificada; `op_id` único |
| `resena` | Reseña ligada a check-in o marcada `origen='semilla'` |
| `resena_criterio` | Calificación por criterio |
| `ficha_criterio_resumen` | Barras precalculadas |
| `favorito` | Botón “Guardar” |

Reglas:

- `resena.check_in_id` único.
- `CHECK (origen = 'semilla' OR check_in_id IS NOT NULL)`.
- `recalcular_calificacion(ficha)` aplica `(v·R + m·C)/(v+m)` con `m = 10`.

### 4.4 Rutas e itinerarios

- `ruta_parada` reemplaza a `ruta_poi` (`ficha_id`, `orden`, `duracion`, `nota`).
- `itinerario` agrega `destino_id`, `personas`, `hora_inicio`, `modo_transporte`, `origen`, `origen_nombre`, `regreso_al_origen`, `distancia_total_m`, `num_dias`, `generado_por`.
- `itinerario_parada` agrega `salida`, `traslado_m`, `traslado_polyline`, `nota`; `traslado_km` → `traslado_m`.
- `parametros` se conserva con la propuesta completa para el round-trip offline.

### 4.5 Ruteo

#### `config_generador`

`clave` PK, `valor` numeric, `descripcion`. Claves: `tarifa_km_mxn`, `factor_duracion_ruteo`, `buffer_parada_min`, `hora_inicio_default_min`, ventanas de comida, `velocidad_estimada_kmh`, `factor_sinuosidad`.

#### `traslado`

`origen_id`, `destino_id`, `perfil`, `distancia_m`, `duracion_s`, `ruta` (LineString), `polyline`, `proveedor`, `version_red`, `obsoleto`, `calculado_en`. PK `(origen_id, destino_id, perfil)`.

- Se llena con un worker OSRM por lotes.
- Un trigger marca obsoletos los traslados cuando cambia la ubicación o el punto de ruteo.
- Respaldo: línea recta × 1.35 ÷ 40 km/h.

---

### 4.6 Prestador, servicios, actividades y tarifas

> Corrección aprobada 2026-12-09. Ver `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`.

#### `prestador`

Persona o empresa que ofrece servicios. Puede estar vinculada a un `usuario`.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | — |
| `usuario_id` | uuid FK | nullable; cuenta de acceso |
| `tipo` | text | `persona`, `empresa`, `cooperativa` |
| `nombre` | text | — |
| `descripcion` | text | — |
| `telefono` | text | — |
| `whatsapp` | text | — |
| `correo_contacto` | text | — |
| `sitio_web` | text | — |
| `instagram` | text | — |
| `idiomas` | text[] | — |
| `verificado` | boolean | — |
| `estado` | text | `activo`, `suspendido` |
| `creado_en`/`actualizado_en` | timestamptz | — |

#### `servicio`

Oferta de un prestador. **Siempre ocurre en un `lugar` o tiene `punto_encuentro`**; `area_cobertura` solo para servicios móviles.

| Columna | Tipo | Notas |
|---|---|---|
| `ficha_id` | uuid PK | FK a `ficha`; la ficha lleva `tipo='servicio'` |
| `prestador_id` | uuid FK | — |
| `lugar_id` | uuid FK | nullable |
| `nombre` | text | — |
| `clase` | text | `guia`, `tour`, `taller`, `renta`, `transporte`, `fotografia` |
| `modalidad` | text | `en_sitio`, `punto_encuentro`, `a_domicilio`, `zona` |
| `punto_encuentro` | geometry(Point,4326) | nullable |
| `area_cobertura` | geometry(MultiPolygon,4326) | solo móviles |
| `duracion_min`/`duracion_max` | smallint | — |
| `precio` | numeric(10,2) | — |
| `unidad_precio` | text | persona/vehículo/grupo |
| `capacidad` | smallint | — |
| `idiomas` | text[] | — |
| `incluye` | text[] | — |
| `requiere_reserva` | boolean | solo contacto |
| `horario`/`temporada` | — | — |
| `estado` | text | borrador/publicado/oculto |
| `es_ejemplo` | boolean | — |

La **renta** (lancha, kayak, equipo) es un `servicio` con `clase='renta'` y `modalidad='en_sitio'`.

#### `actividad`

Experiencia que se hace en un lugar, un sendero o una zona.

| Columna | Tipo | Notas |
|---|---|---|
| `ficha_id` | uuid PK | FK a `ficha`; la ficha lleva `tipo='actividad'` |
| `lugar_id` | uuid FK | nullable |
| `servicio_id` | uuid FK | nullable |
| `nombre` | text | — |
| `modo` | text | `autoguiada`, `con_prestador` |
| `sendero` | geometry(LineString,4326) | nullable |
| `dificultad` | text | baja/media/alta |
| `duracion_min`/`duracion_max` | smallint | — |
| `temporada` | text | — |
| `requiere_equipo` | boolean | — |
| `edad_min` | smallint | — |
| `costo` | numeric(10,2) | — |
| `es_recomendacion` | boolean | aporte de comunidad |
| `estado` | text | — |

#### `tarifa`

Varias tarifas por lugar/evento.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | — |
| `ficha_id` | uuid FK | — |
| `nombre` | text | Adulto, Niño, Estudiante… |
| `tipo_persona` | text | adulto/niño/estudiante/inapam/general |
| `precio` | numeric(10,2) | ≥ 0 |
| `moneda` | char(3) | MXN |
| `unidad` | text | persona/vehículo/grupo |
| `condiciones` | text | — |
| `vigencia_inicio`/`fin` | date | — |
| `es_base` | boolean | la usa el generador |

`ficha.precio_min`/`precio_max` se mantienen como resumen; `es_base` define el cálculo.

#### Contacto con herencia

Precedencia: `ficha` → `negocio` → `prestador`. Si una ficha no define contacto, se usa el del negocio/prestador. La UI indica el origen.

#### `lugar_padre_id`

Jerarquía de lugares (parque → mirador; presa → restaurante). El generador evita duplicar la visita.

#### `duracion_observada`

| Columna | Tipo | Notas |
|---|---|---|
| `ficha_id` | uuid FK | — |
| `fuente` | text | `proveedor`, `categoria`, `check_in`, `aporte`, `modelo` |
| `p50_min` | smallint | — |
| `p90_min` | smallint | — |
| `n` | integer | muestra |
| `actualizado_en` | timestamptz | — |

#### `aporte`

Contribución del usuario: recomendación, duración real, mejor hora, temporada, fotos. Se modera y alimenta `duracion_observada`.

#### Autoría de rutas

`ruta` agrega `ruta_origen_id`, `version`, `es_derivada`, `atribucion`. Copiar y modificar crea una ruta nueva del usuario; la original no cambia.

---

## 5. Vistas y funciones

| Objeto | Uso | Dueño |
|---|---|---|
| `v_ficha_geo` | Punto de cualquier ficha (evento hereda) | SQL |
| `v_poi_mapa` | Pin, dirección y GeoJSON | SQL |
| `v_eventos_por_poi` | “Eventos próximos” | SQL |
| `v_traslados_faltantes` | Cola del worker | SQL |
| `poi_abierto_en` | Horario con excepciones | SQL |
| `evento_activo_en` | Vigencia y frecuencia | SQL |
| `ficha_disponible_en` | Abierto según tipo | SQL |
| `pois_cercanos` | Endpoint geográfico | SQL |
| `traslado_costo` | km × tarifa | SQL |
| `recalcular_calificacion` | Promedio ponderado | SQL |
| `candidatos_itinerario` | **No duplicar**; el generador vive en TS | TS |

Regla: si una regla ya existe en `itinerario-core`, no se reimplementa en SQL.

---

## 6. Relaciones principales

```text
municipio 1─* destino
destino   1─* ficha
usuario   1─* negocio        (propietario)
negocio   1─* suscripcion
negocio   1─* poi
ficha     1─1 poi            (subtipo)
ficha     1─1 evento         (subtipo)
ficha     1─1 servicio       (subtipo)
ficha     1─1 actividad      (subtipo)
ficha     1─* tarifa
prestador 1─* negocio
prestador 1─* servicio
lugar     1─* actividad
servicio  1─* actividad
evento    *─1 poi            (lugar)
ficha     1─* media
ficha     1─* resena
check_in  1─1 resena
usuario   1─* check_in
usuario   1─* favorito
ruta      1─* ruta_parada
ficha     1─* ruta_parada
usuario   1─* itinerario
itinerario 1─* itinerario_parada
ficha     1─* itinerario_parada
poi       1─* traslado       (origen/destino)
```

---

## 7. Orden de migraciones v2

| # | Migración | Contenido | Riesgo |
|---|---|---|---|
| 1 | `DestinosContactoYHonestidad` | `municipio`, `destino`, `poi` (contacto, `es_ejemplo`, ruteo), reset de reseñas | Bajo |
| 2 | `HorariosYMedia` | `poi_horario`, excepciones, `media` | Medio |
| 3 | `CategoriasJerarquicas` | columnas de categoría y catálogos | Medio |
| 4 | `PrestadorServiciosTarifas` | `prestador`, `servicio`, `actividad`, `tarifa`, `duracion_observada`, `aporte` | Alto |
| 5 | `FichaEventosResenas` | `ficha`, subtipos, eventos, reseñas, favoritos, `ruta_parada` | Alto |
| 6 | `TrasladosYGenerador` | `config_generador`, `traslado`, columnas de itinerario | Medio |

Cada `down` debe ser real. La migración 4 exige respaldo y ventana de mantenimiento.

---

## 8. Reglas de datos

1. **Nada inventado como real.** `es_ejemplo = true` para datos de demostración.
2. **Reseñas con origen.** `verificada` o `semilla`; nunca un promedio sin filas.
3. **Contacto directo.** Un POI real debe tener `telefono` o `whatsapp`.
4. **Coordenadas verificables.** `ubicacion_fuente` y `ubicacion_precision_m`; no se inventan.
5. **Catálogos completos.** Un POI no existe sin municipio, destino y categoría.
6. **Borrado lógico** para sincronización; no borrar filas referenciadas.
7. **Idempotencia** por `op_id` en sync e itinerarios.
8. **Contacto con herencia:** `ficha → negocio → prestador`; no se inventan números.
9. **Tarifas múltiples:** cada ficha puede tener varias; `es_base` define el cálculo.
10. **Renta = servicio del lugar:** `servicio.clase='renta'`, `modalidad='en_sitio'`.
11. **Servicio ubicado:** `lugar_id` o `punto_encuentro`; `area_cobertura` solo si es móvil.
12. **Autoría de ruta:** copiar y modificar crea una ruta nueva con atribución; la original no cambia.

---

### Lectura del modelo final (OLA-4-B1)

La migración `ApiModeloFinal` añade funciones de lectura que la API usa en
lugar de las columnas heredadas:

| Función | Devuelve |
|---|---|
| `horario_de_lugar(poi_id)` | `Horario` del contrato reconstruido desde `poi_horario` y `poi_horario_excepcion`; `{}` si no hay datos |
| `fotos_de_lugar(poi_id)` | URLs de `media` ordenadas por portada y `orden`, sin duplicados |
| `imagen_de_lugar(poi_id)` | Primera foto o `NULL` |

La migración **`LimpiezaLegado` (OLA-4-B3)** retiró `v_poi_api`, `poi.horario`,
`poi.fotos`, `poi.contacto` y `itinerario_parada.traslado_km`. Las escrituras
de admin, importador, lugares y seeds escriben directamente `poi_horario`,
`poi_horario_excepcion` y `media`; el contacto vive en las columnas de `ficha`.
El `down` recrea las columnas, las rellena desde las tablas normalizadas y
restaura la vista y los triggers.

## 9. Estado de la base de desarrollo

- Esquema: migraciones DB-01…DB-04 + OLA-1 (`DestinosContactoYHonestidad`, `HorariosYMedia`) aplicadas.
- Datos: 5 municipios, 5 destinos, 6 categorías, 10 POIs reales de piloto, 0 negocios y 2 rutas de piloto.
- Perfiles: 6 usuarios (ver `05` y `10`).
- Los POIs del piloto tienen `es_ejemplo = false`; las reseñas/calificaciones se resetearon a 0/NULL.
- Respaldo previo al vaciado: `trekko_dev_backup_2026-12-09.sql` (fuera del repo).

> No ejecutar `seed:demo` sobre datos reales: repoblaría el catálogo sintético. `seed:dev` ya no crea POIs. Ver `10_DATOS_SEEDS_OPERACION.md`.
