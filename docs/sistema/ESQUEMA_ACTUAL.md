# Esquema actual de `trekko_dev` — Ola 4

**Generado desde la base real** (2026-12-10), después de Ola 4.

> `spatial_ref_sys` (PostGIS) y `migrations` se omiten por ser infraestructura.
> Las geometrías son `geometry(Point|LineString|MultiPolygon, 4326)` según la tabla.

## Enums

| Enum | Valores |
|---|---|
| `estado_cuenta` | activa, suspendida, bloqueada |
| `estado_ruta` | borrador, validada, publicada |
| `estado_suscripcion` | pendiente, activa, vencida, cancelada |
| `plan_suscripcion` | gratuito, premium |
| `rol_usuario` | explorador, creador, anfitrion, institucional, admin |
| `tipo_ruta` | original, comunitaria |

## Resumen

| Tabla | Filas | Columnas | PK | FKs | Checks |
|---|---:|---:|---|---:|---:|
| `actividad` | 0 | 18 | sí | 4 | 9 |
| `aporte` | 3 | 10 | sí | 2 | 2 |
| `categoria` | 6 | 5 | sí | 0 | 1 |
| `categoria_criterio` | 0 | 3 | sí | 2 | 1 |
| `check_in` | 3 | 11 | sí | 2 | 3 |
| `config_generador` | 8 | 4 | sí | 0 | 0 |
| `criterio` | 4 | 4 | sí | 0 | 0 |
| `destino` | 5 | 7 | sí | 1 | 2 |
| `duracion_observada` | 0 | 6 | sí | 1 | 5 |
| `favorito` | 3 | 3 | sí | 2 | 0 |
| `ficha` | 10 | 30 | sí | 2 | 9 |
| `ficha_criterio_resumen` | 0 | 5 | sí | 2 | 2 |
| `itinerario` | 2 | 26 | sí | 4 | 4 |
| `itinerario_parada` | 7 | 14 | sí | 3 | 1 |
| `media` | 29 | 10 | sí | 2 | 1 |
| `municipio` | 5 | 7 | sí | 0 | 0 |
| `negocio` | 1 | 10 | sí | 4 | 0 |
| `poi` | 10 | 43 | sí | 6 | 8 |
| `poi_horario` | 70 | 7 | sí | 1 | 3 |
| `poi_horario_excepcion` | 0 | 8 | sí | 1 | 1 |
| `prestador` | 1 | 15 | sí | 1 | 3 |
| `refresh_token` | 30 | 10 | sí | 1 | 0 |
| `resena` | 3 | 10 | sí | 3 | 3 |
| `resena_criterio` | 8 | 3 | sí | 2 | 1 |
| `ruta` | 2 | 18 | sí | 3 | 4 |
| `ruta_poi` | 6 | 5 | sí | 3 | 2 |
| `servicio` | 0 | 23 | sí | 4 | 13 |
| `suscripcion` | 0 | 10 | sí | 1 | 1 |
| `sync_operacion` | 2 | 8 | sí | 1 | 1 |
| `tarifa` | 0 | 11 | sí | 1 | 4 |
| `traslado` | 270 | 11 | sí | 2 | 4 |
| `usuario` | 9 | 15 | sí | 0 | 5 |

## Tablas

### `actividad`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `ficha_id` | `uuid` | NO |  |
| 2 | `tipo` | `text` | NO | 'actividad'::text |
| 3 | `lugar_id` | `uuid` | YES |  |
| 4 | `servicio_id` | `uuid` | YES |  |
| 5 | `nombre` | `text` | NO |  |
| 6 | `modo` | `text` | NO |  |
| 7 | `sendero` | `geometry` | YES |  |
| 8 | `dificultad` | `text` | YES |  |
| 9 | `duracion_min` | `smallint` | YES |  |
| 10 | `duracion_max` | `smallint` | YES |  |
| 11 | `temporada` | `text` | YES |  |
| 12 | `requiere_equipo` | `boolean` | NO | false |
| 13 | `edad_min` | `smallint` | YES |  |
| 14 | `costo` | `numeric` | YES |  |
| 15 | `es_recomendacion` | `boolean` | NO | false |
| 16 | `estado` | `text` | NO | 'borrador'::text |
| 17 | `creado_en` | `timestamp with time zone` | NO | now() |
| 18 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (ficha_id)
**FK:** `actividad_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `actividad_lugar_id_fkey` FOREIGN KEY (lugar_id) REFERENCES poi(id) ON DELETE SET NULL; `actividad_servicio_id_fkey` FOREIGN KEY (servicio_id) REFERENCES servicio(ficha_id) ON DELETE SET NULL; `fk_actividad_ficha_tipo` FOREIGN KEY (ficha_id, tipo) REFERENCES ficha(id, tipo) ON DELETE CASCADE
**Checks:**
- `actividad_costo_check` CHECK (((costo IS NULL) OR (costo >= (0)::numeric)))
- `actividad_dificultad_check` CHECK ((dificultad = ANY (ARRAY['baja'::text, 'media'::text, 'alta'::text])))
- `actividad_duracion_max_check` CHECK (((duracion_max IS NULL) OR (duracion_max > 0)))
- `actividad_duracion_min_check` CHECK (((duracion_min IS NULL) OR (duracion_min > 0)))
- `actividad_edad_min_check` CHECK (((edad_min IS NULL) OR (edad_min >= 0)))
- `actividad_estado_check` CHECK ((estado = ANY (ARRAY['borrador'::text, 'publicado'::text, 'oculto'::text])))
- `actividad_modo_check` CHECK ((modo = ANY (ARRAY['autoguiada'::text, 'con_prestador'::text])))
- `actividad_tipo_check` CHECK ((tipo = 'actividad'::text))
- `ck_actividad_duracion` CHECK (((duracion_min IS NULL) OR (duracion_max IS NULL) OR (duracion_max >= duracion_min)))
**Índices:** `actividad_pkey`; `idx_actividad_lugar`; `idx_actividad_servicio`

### `aporte`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `ficha_id` | `uuid` | NO |  |
| 3 | `usuario_id` | `uuid` | NO |  |
| 4 | `tipo` | `text` | NO |  |
| 5 | `texto` | `text` | YES |  |
| 6 | `duracion_min` | `smallint` | YES |  |
| 7 | `fotos` | `text[]` | NO | '{}'::text[] |
| 8 | `estado` | `text` | NO | 'pendiente'::text |
| 9 | `creado_en` | `timestamp with time zone` | NO | now() |
| 10 | `op_id` | `uuid` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `aporte_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `aporte_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Checks:**
- `aporte_duracion_min_check` CHECK (((duracion_min IS NULL) OR (duracion_min > 0)))
- `ck_aporte_estado` CHECK ((estado = ANY (ARRAY['pendiente'::text, 'aprobado'::text, 'rechazado'::text])))
**Índices:** `aporte_pkey`; `idx_aporte_estado`; `idx_aporte_ficha`; `idx_aporte_usuario`; `uq_aporte_op`

### `categoria`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `smallint` | NO | nextval('categoria_id_seq'::regclass) |
| 2 | `slug` | `text` | NO |  |
| 3 | `nombre` | `text` | NO |  |
| 4 | `tipo_gasto` | `text` | NO |  |
| 5 | `icono` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**Únicos:** `categoria_slug_key` UNIQUE (slug)
**Checks:**
- `ck_categoria_tipo_gasto` CHECK ((tipo_gasto = ANY (ARRAY['comida'::text, 'hospedaje'::text, 'acceso'::text, 'compra'::text, 'actividad'::text, 'otro'::text])))
**Índices:** `categoria_pkey`; `categoria_slug_key`

### `categoria_criterio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `categoria_id` | `smallint` | NO |  |
| 2 | `criterio_id` | `smallint` | NO |  |
| 3 | `orden` | `smallint` | NO | 0 |

**PK:** PRIMARY KEY (categoria_id, criterio_id)
**FK:** `categoria_criterio_categoria_id_fkey` FOREIGN KEY (categoria_id) REFERENCES categoria(id) ON DELETE CASCADE; `categoria_criterio_criterio_id_fkey` FOREIGN KEY (criterio_id) REFERENCES criterio(id) ON DELETE CASCADE
**Checks:**
- `categoria_criterio_orden_check` CHECK ((orden >= 0))
**Índices:** `categoria_criterio_pkey`

### `check_in`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `usuario_id` | `uuid` | NO |  |
| 3 | `ficha_id` | `uuid` | NO |  |
| 4 | `ubicacion` | `geometry` | YES |  |
| 5 | `precision_m` | `smallint` | YES |  |
| 6 | `distancia_m` | `integer` | YES |  |
| 7 | `metodo` | `text` | NO |  |
| 8 | `op_id` | `uuid` | NO |  |
| 9 | `fecha` | `timestamp with time zone` | NO | now() |
| 10 | `sincronizado` | `boolean` | NO | false |
| 11 | `duracion_min` | `smallint` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `check_in_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `check_in_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Únicos:** `uq_check_in_op` UNIQUE (op_id)
**Checks:**
- `check_in_distancia_m_check` CHECK (((distancia_m IS NULL) OR (distancia_m >= 0)))
- `check_in_duracion_min_check` CHECK (((duracion_min IS NULL) OR (duracion_min > 0)))
- `check_in_precision_m_check` CHECK (((precision_m IS NULL) OR (precision_m >= 0)))
**Índices:** `check_in_pkey`; `idx_check_in_ficha`; `idx_check_in_usuario_fecha`; `uq_check_in_op`

### `config_generador`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `clave` | `text` | NO |  |
| 2 | `valor` | `numeric` | NO |  |
| 3 | `descripcion` | `text` | YES |  |
| 4 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (clave)
**Índices:** `config_generador_pkey`

### `criterio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `smallint` | NO | nextval('criterio_id_seq'::regclass) |
| 2 | `slug` | `text` | NO |  |
| 3 | `nombre` | `text` | NO |  |
| 4 | `activo` | `boolean` | NO | true |

**PK:** PRIMARY KEY (id)
**Únicos:** `criterio_slug_key` UNIQUE (slug)
**Índices:** `criterio_pkey`; `criterio_slug_key`

### `destino`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `smallint` | NO | nextval('destino_id_seq'::regclass) |
| 2 | `slug` | `text` | NO |  |
| 3 | `nombre` | `text` | NO |  |
| 4 | `municipio_id` | `smallint` | NO |  |
| 5 | `es_pueblo_magico` | `boolean` | NO | false |
| 6 | `centro` | `geometry` | NO |  |
| 7 | `zoom_mapa` | `smallint` | NO | 14 |

**PK:** PRIMARY KEY (id)
**FK:** `destino_municipio_id_fkey` FOREIGN KEY (municipio_id) REFERENCES municipio(id) ON DELETE CASCADE
**Únicos:** `destino_slug_key` UNIQUE (slug)
**Checks:**
- `ck_destino_srid` CHECK ((st_srid(centro) = 4326))
- `ck_destino_zoom` CHECK (((zoom_mapa >= 1) AND (zoom_mapa <= 22)))
**Índices:** `destino_pkey`; `destino_slug_key`; `idx_destino_municipio`

### `duracion_observada`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `ficha_id` | `uuid` | NO |  |
| 2 | `fuente` | `text` | NO |  |
| 3 | `p50_min` | `smallint` | YES |  |
| 4 | `p90_min` | `smallint` | YES |  |
| 5 | `n` | `integer` | NO | 0 |
| 6 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (ficha_id, fuente)
**FK:** `duracion_observada_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE
**Checks:**
- `ck_duracion_observada_fuente` CHECK ((fuente = ANY (ARRAY['proveedor'::text, 'categoria'::text, 'check_in'::text, 'aporte'::text, 'modelo'::text])))
- `ck_duracion_observada_rango` CHECK (((p50_min IS NULL) OR (p90_min IS NULL) OR (p90_min >= p50_min)))
- `duracion_observada_n_check` CHECK ((n >= 0))
- `duracion_observada_p50_min_check` CHECK (((p50_min IS NULL) OR (p50_min > 0)))
- `duracion_observada_p90_min_check` CHECK (((p90_min IS NULL) OR (p90_min > 0)))
**Índices:** `pk_duracion_observada`

### `favorito`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `usuario_id` | `uuid` | NO |  |
| 2 | `ficha_id` | `uuid` | NO |  |
| 3 | `creado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (usuario_id, ficha_id)
**FK:** `favorito_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `favorito_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Índices:** `idx_favorito_ficha`; `pk_favorito`

### `ficha`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `tipo` | `text` | NO | 'lugar'::text |
| 3 | `slug` | `text` | YES |  |
| 4 | `nombre` | `text` | NO |  |
| 5 | `subtitulo` | `text` | YES |  |
| 6 | `descripcion_corta` | `text` | YES |  |
| 7 | `descripcion` | `text` | YES |  |
| 8 | `categoria_id` | `smallint` | YES |  |
| 9 | `destino_id` | `smallint` | YES |  |
| 10 | `es_gratis` | `boolean` | NO | false |
| 11 | `precio_min` | `numeric` | YES |  |
| 12 | `precio_max` | `numeric` | YES |  |
| 13 | `unidad_precio` | `text` | YES |  |
| 14 | `precio_nota` | `text` | YES |  |
| 15 | `costo_estimado` | `numeric` | YES |  |
| 16 | `duracion_visita_min` | `smallint` | YES |  |
| 17 | `duracion_visita_max` | `smallint` | YES |  |
| 18 | `puntuacion_base` | `numeric` | YES |  |
| 19 | `telefono` | `text` | YES |  |
| 20 | `whatsapp` | `text` | YES |  |
| 21 | `sitio_web` | `text` | YES |  |
| 22 | `instagram` | `text` | YES |  |
| 23 | `calificacion` | `numeric` | YES |  |
| 24 | `calificacion_ponderada` | `numeric` | YES |  |
| 25 | `num_resenas` | `integer` | NO | 0 |
| 26 | `estado` | `text` | NO | 'publicado'::text |
| 27 | `es_ejemplo` | `boolean` | NO | false |
| 28 | `eliminado_en` | `timestamp with time zone` | YES |  |
| 29 | `creado_en` | `timestamp with time zone` | NO | now() |
| 30 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (id)
**FK:** `ficha_categoria_id_fkey` FOREIGN KEY (categoria_id) REFERENCES categoria(id) ON DELETE RESTRICT; `ficha_destino_id_fkey` FOREIGN KEY (destino_id) REFERENCES destino(id) ON DELETE RESTRICT
**Únicos:** `ficha_id_tipo_uk` UNIQUE (id, tipo); `ficha_slug_key` UNIQUE (slug)
**Checks:**
- `ck_ficha_duracion` CHECK (((duracion_visita_min IS NULL) OR (duracion_visita_max IS NULL) OR (duracion_visita_max >= duracion_visita_min)))
- `ck_ficha_precio` CHECK (((precio_min IS NULL) OR (precio_max IS NULL) OR (precio_max >= precio_min)))
- `ficha_duracion_visita_max_check` CHECK (((duracion_visita_max IS NULL) OR (duracion_visita_max > 0)))
- `ficha_duracion_visita_min_check` CHECK (((duracion_visita_min IS NULL) OR (duracion_visita_min > 0)))
- `ficha_estado_check` CHECK ((estado = ANY (ARRAY['borrador'::text, 'en_revision'::text, 'publicado'::text, 'oculto'::text])))
- `ficha_num_resenas_check` CHECK ((num_resenas >= 0))
- `ficha_precio_max_check` CHECK (((precio_max IS NULL) OR (precio_max >= (0)::numeric)))
- `ficha_precio_min_check` CHECK (((precio_min IS NULL) OR (precio_min >= (0)::numeric)))
- `ficha_tipo_check` CHECK ((tipo = ANY (ARRAY['lugar'::text, 'evento'::text, 'actividad'::text, 'servicio'::text])))
**Índices:** `ficha_id_tipo_uk`; `ficha_pkey`; `ficha_slug_key`; `idx_ficha_categoria`; `idx_ficha_destino`; `idx_ficha_estado`

### `ficha_criterio_resumen`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `ficha_id` | `uuid` | NO |  |
| 2 | `criterio_id` | `smallint` | NO |  |
| 3 | `promedio` | `numeric` | YES |  |
| 4 | `n` | `integer` | NO | 0 |
| 5 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (ficha_id, criterio_id)
**FK:** `ficha_criterio_resumen_criterio_id_fkey` FOREIGN KEY (criterio_id) REFERENCES criterio(id) ON DELETE CASCADE; `ficha_criterio_resumen_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE
**Checks:**
- `ficha_criterio_resumen_n_check` CHECK ((n >= 0))
- `ficha_criterio_resumen_promedio_check` CHECK (((promedio IS NULL) OR ((promedio >= (0)::numeric) AND (promedio <= (5)::numeric))))
**Índices:** `ficha_criterio_resumen_pkey`

### `itinerario`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `usuario_id` | `uuid` | NO |  |
| 3 | `titulo` | `varchar` | YES |  |
| 4 | `municipio_id` | `smallint` | NO |  |
| 5 | `fecha_viaje` | `date` | NO |  |
| 6 | `presupuesto_mxn` | `numeric` | NO |  |
| 7 | `duracion_solicitada_min` | `integer` | NO |  |
| 8 | `intereses` | `text[]` | NO | '{}'::text[] |
| 9 | `parametros` | `jsonb` | NO |  |
| 10 | `costo_total` | `numeric` | NO |  |
| 11 | `duracion_total_min` | `integer` | NO |  |
| 12 | `desglose` | `jsonb` | NO |  |
| 13 | `advertencias` | `jsonb` | NO | '[]'::jsonb |
| 14 | `origen_ruta_id` | `uuid` | YES |  |
| 15 | `op_id` | `uuid` | YES |  |
| 16 | `created_at` | `timestamp with time zone` | NO | now() |
| 17 | `updated_at` | `timestamp with time zone` | NO | now() |
| 18 | `deleted_at` | `timestamp with time zone` | YES |  |
| 27 | `destino_id` | `smallint` | YES |  |
| 28 | `personas` | `smallint` | YES |  |
| 29 | `hora_inicio` | `time` | YES |  |
| 30 | `modo_transporte` | `text` | YES |  |
| 31 | `origen` | `text` | YES |  |
| 32 | `distancia_total_m` | `integer` | YES |  |
| 33 | `num_dias` | `smallint` | YES |  |
| 34 | `generado_por` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `itinerario_destino_id_fkey` FOREIGN KEY (destino_id) REFERENCES destino(id) ON DELETE RESTRICT; `itinerario_municipio_id_fkey` FOREIGN KEY (municipio_id) REFERENCES municipio(id); `itinerario_origen_ruta_id_fkey` FOREIGN KEY (origen_ruta_id) REFERENCES ruta(id) ON DELETE SET NULL; `itinerario_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Checks:**
- `itinerario_distancia_total_m_check` CHECK (((distancia_total_m IS NULL) OR (distancia_total_m >= 0)))
- `itinerario_modo_transporte_check` CHECK (((modo_transporte IS NULL) OR (modo_transporte = ANY (ARRAY['auto'::text, 'caminando'::text, 'bicicleta'::text, 'publico'::text]))))
- `itinerario_num_dias_check` CHECK (((num_dias IS NULL) OR (num_dias > 0)))
- `itinerario_personas_check` CHECK (((personas IS NULL) OR (personas > 0)))
**Índices:** `idx_itinerario_usuario`; `itinerario_pkey`; `uq_itinerario_usuario_op`

### `itinerario_parada`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `itinerario_id` | `uuid` | NO |  |
| 2 | `dia` | `smallint` | NO | 1 |
| 3 | `orden` | `smallint` | NO |  |
| 4 | `poi_id` | `uuid` | NO |  |
| 5 | `hora_llegada` | `time` | NO |  |
| 6 | `duracion_visita_min` | `smallint` | NO |  |
| 7 | `costo` | `numeric` | NO | 0 |
| 9 | `traslado_min` | `smallint` | YES |  |
| 10 | `traslado_costo` | `numeric` | YES |  |
| 11 | `ficha_id` | `uuid` | YES |  |
| 16 | `traslado_m` | `integer` | YES |  |
| 17 | `traslado_polyline` | `text` | YES |  |
| 18 | `salida` | `time` | YES |  |
| 19 | `nota` | `text` | YES |  |

**PK:** PRIMARY KEY (itinerario_id, dia, orden)
**FK:** `fk_itinerario_parada_ficha` FOREIGN KEY (ficha_id) REFERENCES ficha(id); `itinerario_parada_itinerario_id_fkey` FOREIGN KEY (itinerario_id) REFERENCES itinerario(id) ON DELETE CASCADE; `itinerario_parada_poi_id_fkey` FOREIGN KEY (poi_id) REFERENCES poi(id)
**Checks:**
- `itinerario_parada_traslado_m_check` CHECK (((traslado_m IS NULL) OR (traslado_m >= 0)))
**Índices:** `idx_itinerario_parada_ficha`; `itinerario_parada_pkey`

### `media`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `poi_id` | `uuid` | YES |  |
| 3 | `ficha_id` | `uuid` | YES |  |
| 4 | `url` | `text` | NO |  |
| 5 | `miniatura_url` | `text` | YES |  |
| 6 | `alt` | `text` | YES |  |
| 7 | `credito` | `text` | YES |  |
| 8 | `orden` | `smallint` | NO | 0 |
| 9 | `es_portada` | `boolean` | NO | false |
| 10 | `creado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (id)
**FK:** `fk_media_ficha` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `media_poi_id_fkey` FOREIGN KEY (poi_id) REFERENCES poi(id) ON DELETE CASCADE
**Checks:**
- `ck_media_origen` CHECK (((poi_id IS NOT NULL) OR (ficha_id IS NOT NULL)))
**Índices:** `idx_media_ficha`; `idx_media_poi`; `media_pkey`

### `municipio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `smallint` | NO | nextval('municipio_id_seq'::regclass) |
| 2 | `clave` | `text` | NO |  |
| 3 | `nombre` | `text` | NO |  |
| 4 | `es_pueblo_magico` | `boolean` | NO | false |
| 5 | `centroide` | `geometry` | NO |  |
| 6 | `clave_inegi` | `char` | YES |  |
| 7 | `estado` | `text` | NO | 'Aguascalientes'::text |

**PK:** PRIMARY KEY (id)
**Únicos:** `municipio_clave_key` UNIQUE (clave); `uq_municipio_clave_inegi` UNIQUE (clave_inegi)
**Índices:** `municipio_clave_key`; `municipio_pkey`; `uq_municipio_clave_inegi`

### `negocio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `propietario_id` | `uuid` | YES |  |
| 3 | `nombre` | `varchar` | NO |  |
| 4 | `categoria_id` | `smallint` | NO |  |
| 5 | `contacto` | `jsonb` | NO | '{}'::jsonb |
| 6 | `verificado` | `boolean` | NO | false |
| 7 | `creado_por` | `uuid` | YES |  |
| 8 | `created_at` | `timestamp with time zone` | NO | now() |
| 9 | `updated_at` | `timestamp with time zone` | NO | now() |
| 10 | `prestador_id` | `uuid` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `negocio_categoria_id_fkey` FOREIGN KEY (categoria_id) REFERENCES categoria(id); `negocio_creado_por_fkey` FOREIGN KEY (creado_por) REFERENCES usuario(id); `negocio_prestador_id_fkey` FOREIGN KEY (prestador_id) REFERENCES prestador(id) ON DELETE SET NULL; `negocio_propietario_id_fkey` FOREIGN KEY (propietario_id) REFERENCES usuario(id) ON DELETE SET NULL
**Índices:** `idx_negocio_prestador`; `idx_negocio_propietario`; `negocio_pkey`

### `poi`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `nombre` | `varchar` | NO |  |
| 3 | `descripcion` | `text` | YES |  |
| 4 | `categoria_id` | `smallint` | NO |  |
| 5 | `municipio_id` | `smallint` | NO |  |
| 6 | `ubicacion` | `geometry` | NO |  |
| 7 | `direccion` | `text` | YES |  |
| 8 | `costo_promedio` | `numeric` | NO | 0 |
| 9 | `duracion_visita_min` | `smallint` | NO | 60 |
| 13 | `negocio_id` | `uuid` | YES |  |
| 14 | `destacado` | `boolean` | NO | false |
| 15 | `punto_seguro` | `boolean` | NO | false |
| 16 | `calificacion_promedio` | `numeric` | YES |  |
| 17 | `num_resenas` | `integer` | NO | 0 |
| 18 | `puntuacion_visible` | `numeric` | YES |  |
| 19 | `verificado_en_campo` | `boolean` | NO | false |
| 20 | `activo` | `boolean` | NO | true |
| 21 | `created_at` | `timestamp with time zone` | NO | now() |
| 22 | `updated_at` | `timestamp with time zone` | NO | now() |
| 23 | `destino_id` | `smallint` | NO |  |
| 24 | `es_ejemplo` | `boolean` | NO | false |
| 25 | `telefono` | `text` | YES |  |
| 26 | `whatsapp` | `text` | YES |  |
| 27 | `sitio_web` | `text` | YES |  |
| 28 | `punto_ruteo` | `geometry` | YES |  |
| 29 | `tipo_acceso` | `text` | NO | 'pavimentado'::text |
| 30 | `minutos_extra_acceso` | `smallint` | NO | 0 |
| 31 | `ubicacion_fuente` | `text` | NO | 'manual'::text |
| 32 | `ubicacion_precision_m` | `smallint` | YES |  |
| 33 | `google_place_id` | `text` | YES |  |
| 34 | `osm_id` | `bigint` | YES |  |
| 35 | `ficha_id` | `uuid` | NO |  |
| 36 | `lugar_padre_id` | `uuid` | YES |  |
| 37 | `calle` | `text` | YES |  |
| 38 | `num_exterior` | `text` | YES |  |
| 39 | `num_interior` | `text` | YES |  |
| 40 | `colonia` | `text` | YES |  |
| 41 | `zona` | `text` | YES |  |
| 42 | `localidad` | `text` | YES |  |
| 43 | `codigo_postal` | `text` | YES |  |
| 44 | `referencias` | `text` | YES |  |
| 45 | `horario_confirmado` | `boolean` | NO | false |
| 46 | `horario_nota` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `fk_poi_ficha` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `fk_poi_lugar_padre` FOREIGN KEY (lugar_padre_id) REFERENCES poi(id) ON DELETE SET NULL; `poi_categoria_id_fkey` FOREIGN KEY (categoria_id) REFERENCES categoria(id); `poi_destino_id_fkey` FOREIGN KEY (destino_id) REFERENCES destino(id) ON DELETE RESTRICT; `poi_municipio_id_fkey` FOREIGN KEY (municipio_id) REFERENCES municipio(id); `poi_negocio_id_fkey` FOREIGN KEY (negocio_id) REFERENCES negocio(id) ON DELETE SET NULL
**Únicos:** `uq_poi_ficha` UNIQUE (ficha_id)
**Checks:**
- `ck_poi_costo` CHECK ((costo_promedio >= (0)::numeric))
- `ck_poi_duracion` CHECK ((duracion_visita_min > 0))
- `ck_poi_lugar_padre` CHECK (((lugar_padre_id IS NULL) OR (lugar_padre_id <> id)))
- `ck_poi_srid` CHECK ((st_srid(ubicacion) = 4326))
- `poi_minutos_extra_acceso_check` CHECK ((minutos_extra_acceso >= 0))
- `poi_tipo_acceso_check` CHECK ((tipo_acceso = ANY (ARRAY['pavimentado'::text, 'terraceria'::text, 'solo_4x4'::text, 'peatonal'::text])))
- `poi_ubicacion_fuente_check` CHECK ((ubicacion_fuente = ANY (ARRAY['gps_campo'::text, 'geocodificador'::text, 'manual'::text, 'importado'::text])))
- `poi_ubicacion_precision_m_check` CHECK (((ubicacion_precision_m IS NULL) OR (ubicacion_precision_m >= 0)))
**Índices:** `idx_poi_categoria`; `idx_poi_destino`; `idx_poi_lugar_padre`; `idx_poi_municipio`; `idx_poi_negocio`; `idx_poi_nombre_trgm`; `idx_poi_ubicacion_geog`; `idx_poi_ubicacion_gist`; `idx_poi_updated`; `poi_pkey`; `uq_poi_ficha`

### `poi_horario`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `poi_id` | `uuid` | NO |  |
| 2 | `dia_semana` | `smallint` | NO |  |
| 3 | `orden` | `smallint` | NO |  |
| 4 | `cerrado` | `boolean` | NO | false |
| 5 | `abierto_24h` | `boolean` | NO | false |
| 6 | `abre` | `time` | YES |  |
| 7 | `cierra` | `time` | YES |  |

**PK:** PRIMARY KEY (poi_id, dia_semana, orden)
**FK:** `poi_horario_poi_id_fkey` FOREIGN KEY (poi_id) REFERENCES poi(id) ON DELETE CASCADE
**Checks:**
- `ck_poi_horario_dia` CHECK (((dia_semana >= 1) AND (dia_semana <= 7)))
- `ck_poi_horario_estado` CHECK (((cerrado AND (NOT abierto_24h) AND (abre IS NULL) AND (cierra IS NULL)) OR ((NOT cerrado) AND abierto_24h AND (abre IS NULL) AND (cierra IS NULL)) OR ((NOT cerrado) AND (NOT abierto_24h) AND (abre IS NOT NULL) AND (cierra IS NOT NULL))))
- `ck_poi_horario_orden` CHECK ((orden >= 1))
**Índices:** `poi_horario_pkey`

### `poi_horario_excepcion`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `poi_id` | `uuid` | NO |  |
| 3 | `fecha` | `date` | NO |  |
| 4 | `cerrado` | `boolean` | NO | false |
| 5 | `abierto_24h` | `boolean` | NO | false |
| 6 | `abre` | `time` | YES |  |
| 7 | `cierra` | `time` | YES |  |
| 8 | `motivo` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `poi_horario_excepcion_poi_id_fkey` FOREIGN KEY (poi_id) REFERENCES poi(id) ON DELETE CASCADE
**Únicos:** `uq_poi_horario_excepcion` UNIQUE (poi_id, fecha)
**Checks:**
- `ck_poi_horario_excepcion_estado` CHECK (((cerrado AND (NOT abierto_24h) AND (abre IS NULL) AND (cierra IS NULL)) OR ((NOT cerrado) AND abierto_24h AND (abre IS NULL) AND (cierra IS NULL)) OR ((NOT cerrado) AND (NOT abierto_24h) AND (abre IS NOT NULL) AND (cierra IS NOT NULL))))
**Índices:** `idx_poi_horario_excepcion_poi`; `poi_horario_excepcion_pkey`; `uq_poi_horario_excepcion`

### `prestador`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `usuario_id` | `uuid` | YES |  |
| 3 | `tipo` | `text` | NO |  |
| 4 | `nombre` | `text` | NO |  |
| 5 | `descripcion` | `text` | YES |  |
| 6 | `telefono` | `text` | YES |  |
| 7 | `whatsapp` | `text` | YES |  |
| 8 | `correo_contacto` | `text` | YES |  |
| 9 | `sitio_web` | `text` | YES |  |
| 10 | `instagram` | `text` | YES |  |
| 11 | `idiomas` | `text[]` | NO | '{}'::text[] |
| 12 | `verificado` | `boolean` | NO | false |
| 13 | `estado` | `text` | NO | 'activo'::text |
| 14 | `creado_en` | `timestamp with time zone` | NO | now() |
| 15 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (id)
**FK:** `prestador_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL
**Checks:**
- `prestador_estado_check` CHECK ((estado = ANY (ARRAY['activo'::text, 'suspendido'::text])))
- `prestador_nombre_check` CHECK ((btrim(nombre) <> ''::text))
- `prestador_tipo_check` CHECK ((tipo = ANY (ARRAY['persona'::text, 'empresa'::text, 'cooperativa'::text])))
**Índices:** `idx_prestador_usuario`; `prestador_pkey`

### `refresh_token`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `usuario_id` | `uuid` | NO |  |
| 3 | `familia_id` | `uuid` | NO |  |
| 4 | `token_hash` | `text` | NO |  |
| 5 | `expira_en` | `timestamp with time zone` | NO |  |
| 6 | `usado_en` | `timestamp with time zone` | YES |  |
| 7 | `revocado_en` | `timestamp with time zone` | YES |  |
| 8 | `creado_en` | `timestamp with time zone` | NO | now() |
| 9 | `ip` | `inet` | YES |  |
| 10 | `user_agent` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `refresh_token_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Únicos:** `uq_refresh_token_hash` UNIQUE (token_hash)
**Índices:** `idx_refresh_token_familia`; `idx_refresh_token_usuario`; `refresh_token_pkey`; `uq_refresh_token_hash`

### `resena`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `usuario_id` | `uuid` | NO |  |
| 3 | `ficha_id` | `uuid` | NO |  |
| 4 | `check_in_id` | `uuid` | YES |  |
| 5 | `calificacion` | `smallint` | NO |  |
| 6 | `texto` | `text` | YES |  |
| 7 | `origen` | `text` | NO |  |
| 8 | `oculta` | `boolean` | NO | false |
| 9 | `creado_en` | `timestamp with time zone` | NO | now() |
| 10 | `op_id` | `uuid` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `resena_check_in_id_fkey` FOREIGN KEY (check_in_id) REFERENCES check_in(id) ON DELETE CASCADE; `resena_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `resena_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Únicos:** `uq_resena_check_in` UNIQUE (check_in_id)
**Checks:**
- `ck_resena_calificacion` CHECK (((calificacion >= 1) AND (calificacion <= 5)))
- `ck_resena_origen` CHECK ((origen = ANY (ARRAY['verificada'::text, 'semilla'::text])))
- `ck_resena_origen_checkin` CHECK (((origen = 'semilla'::text) OR (check_in_id IS NOT NULL)))
**Índices:** `idx_resena_ficha`; `idx_resena_usuario`; `resena_pkey`; `uq_resena_check_in`; `uq_resena_op`

### `resena_criterio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `resena_id` | `uuid` | NO |  |
| 2 | `criterio_id` | `smallint` | NO |  |
| 3 | `valor` | `smallint` | NO |  |

**PK:** PRIMARY KEY (resena_id, criterio_id)
**FK:** `resena_criterio_criterio_id_fkey` FOREIGN KEY (criterio_id) REFERENCES criterio(id) ON DELETE RESTRICT; `resena_criterio_resena_id_fkey` FOREIGN KEY (resena_id) REFERENCES resena(id) ON DELETE CASCADE
**Checks:**
- `resena_criterio_valor_check` CHECK (((valor >= 1) AND (valor <= 5)))
**Índices:** `resena_criterio_pkey`

### `ruta`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `autor_id` | `uuid` | NO |  |
| 3 | `tipo` | `tipo_ruta` | NO |  |
| 4 | `estado` | `estado_ruta` | NO | 'borrador'::estado_ruta |
| 5 | `titulo` | `varchar` | NO |  |
| 6 | `descripcion` | `text` | YES |  |
| 7 | `municipio_id` | `smallint` | NO |  |
| 8 | `costo_estimado` | `numeric` | NO | 0 |
| 9 | `duracion_min` | `integer` | NO | 0 |
| 10 | `usos` | `integer` | NO | 0 |
| 11 | `guardados` | `integer` | NO | 0 |
| 12 | `publicada_en` | `timestamp with time zone` | YES |  |
| 13 | `created_at` | `timestamp with time zone` | NO | now() |
| 14 | `updated_at` | `timestamp with time zone` | NO | now() |
| 15 | `ruta_origen_id` | `uuid` | YES |  |
| 16 | `version` | `integer` | NO | 1 |
| 17 | `es_derivada` | `boolean` | NO | false |
| 18 | `atribucion` | `text` | YES |  |

**PK:** PRIMARY KEY (id)
**FK:** `ruta_autor_id_fkey` FOREIGN KEY (autor_id) REFERENCES usuario(id); `ruta_municipio_id_fkey` FOREIGN KEY (municipio_id) REFERENCES municipio(id); `ruta_ruta_origen_id_fkey` FOREIGN KEY (ruta_origen_id) REFERENCES ruta(id) ON DELETE SET NULL
**Checks:**
- `ck_ruta_costo` CHECK ((costo_estimado >= (0)::numeric))
- `ck_ruta_derivada_origen` CHECK (((es_derivada = false) OR (ruta_origen_id IS NOT NULL) OR (atribucion IS NOT NULL)))
- `ck_ruta_publicada` CHECK (((estado <> 'publicada'::estado_ruta) OR (publicada_en IS NOT NULL)))
- `ck_ruta_version` CHECK ((version >= 1))
**Índices:** `idx_ruta_autor`; `idx_ruta_estado_tipo`; `idx_ruta_municipio`; `idx_ruta_origen`; `ruta_pkey`

### `ruta_poi`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `ruta_id` | `uuid` | NO |  |
| 2 | `poi_id` | `uuid` | NO |  |
| 3 | `orden` | `smallint` | NO |  |
| 4 | `duracion_visita_min` | `smallint` | NO |  |
| 5 | `ficha_id` | `uuid` | YES |  |

**PK:** PRIMARY KEY (ruta_id, poi_id)
**FK:** `fk_ruta_poi_ficha` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE RESTRICT; `ruta_poi_poi_id_fkey` FOREIGN KEY (poi_id) REFERENCES poi(id) ON DELETE RESTRICT; `ruta_poi_ruta_id_fkey` FOREIGN KEY (ruta_id) REFERENCES ruta(id) ON DELETE CASCADE
**Únicos:** `uq_ruta_poi_orden` UNIQUE (ruta_id, orden) DEFERRABLE INITIALLY DEFERRED
**Checks:**
- `ck_ruta_poi_duracion` CHECK (((duracion_visita_min >= 5) AND (duracion_visita_min <= 480)))
- `ck_ruta_poi_orden` CHECK ((orden > 0))
**Índices:** `idx_ruta_poi_ficha`; `ruta_poi_pkey`; `uq_ruta_poi_orden`

### `servicio`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `ficha_id` | `uuid` | NO |  |
| 2 | `tipo` | `text` | NO | 'servicio'::text |
| 3 | `prestador_id` | `uuid` | NO |  |
| 4 | `lugar_id` | `uuid` | YES |  |
| 5 | `nombre` | `text` | NO |  |
| 6 | `clase` | `text` | NO |  |
| 7 | `modalidad` | `text` | NO |  |
| 8 | `punto_encuentro` | `geometry` | YES |  |
| 9 | `area_cobertura` | `geometry` | YES |  |
| 10 | `duracion_min` | `smallint` | YES |  |
| 11 | `duracion_max` | `smallint` | YES |  |
| 12 | `precio` | `numeric` | YES |  |
| 13 | `unidad_precio` | `text` | YES |  |
| 14 | `capacidad` | `smallint` | YES |  |
| 15 | `idiomas` | `text[]` | NO | '{}'::text[] |
| 16 | `incluye` | `text[]` | NO | '{}'::text[] |
| 17 | `requiere_reserva` | `boolean` | NO | false |
| 18 | `horario` | `jsonb` | YES |  |
| 19 | `temporada` | `text` | YES |  |
| 20 | `estado` | `text` | NO | 'borrador'::text |
| 21 | `es_ejemplo` | `boolean` | NO | false |
| 22 | `creado_en` | `timestamp with time zone` | NO | now() |
| 23 | `actualizado_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (ficha_id)
**FK:** `fk_servicio_ficha_tipo` FOREIGN KEY (ficha_id, tipo) REFERENCES ficha(id, tipo) ON DELETE CASCADE; `servicio_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE; `servicio_lugar_id_fkey` FOREIGN KEY (lugar_id) REFERENCES poi(id) ON DELETE SET NULL; `servicio_prestador_id_fkey` FOREIGN KEY (prestador_id) REFERENCES prestador(id) ON DELETE RESTRICT
**Checks:**
- `ck_servicio_area_modalidad` CHECK (((area_cobertura IS NULL) OR (modalidad = ANY (ARRAY['a_domicilio'::text, 'zona'::text]))))
- `ck_servicio_duracion` CHECK (((duracion_min IS NULL) OR (duracion_max IS NULL) OR (duracion_max >= duracion_min)))
- `ck_servicio_renta` CHECK (((clase <> 'renta'::text) OR (modalidad = 'en_sitio'::text)))
- `ck_servicio_ubicacion` CHECK (((lugar_id IS NOT NULL) OR (punto_encuentro IS NOT NULL) OR (area_cobertura IS NOT NULL)))
- `servicio_capacidad_check` CHECK (((capacidad IS NULL) OR (capacidad > 0)))
- `servicio_clase_check` CHECK ((clase = ANY (ARRAY['guia'::text, 'tour'::text, 'taller'::text, 'renta'::text, 'transporte'::text, 'fotografia'::text])))
- `servicio_duracion_max_check` CHECK (((duracion_max IS NULL) OR (duracion_max > 0)))
- `servicio_duracion_min_check` CHECK (((duracion_min IS NULL) OR (duracion_min > 0)))
- `servicio_estado_check` CHECK ((estado = ANY (ARRAY['borrador'::text, 'publicado'::text, 'oculto'::text])))
- `servicio_modalidad_check` CHECK ((modalidad = ANY (ARRAY['en_sitio'::text, 'punto_encuentro'::text, 'a_domicilio'::text, 'zona'::text])))
- `servicio_precio_check` CHECK (((precio IS NULL) OR (precio >= (0)::numeric)))
- `servicio_tipo_check` CHECK ((tipo = 'servicio'::text))
- `servicio_unidad_precio_check` CHECK ((unidad_precio = ANY (ARRAY['persona'::text, 'vehiculo'::text, 'grupo'::text])))
**Índices:** `idx_servicio_lugar`; `idx_servicio_prestador`; `servicio_pkey`

### `suscripcion`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `negocio_id` | `uuid` | NO |  |
| 3 | `plan` | `plan_suscripcion` | NO | 'gratuito'::plan_suscripcion |
| 4 | `estado` | `estado_suscripcion` | NO | 'pendiente'::estado_suscripcion |
| 5 | `vigencia_inicio` | `date` | YES |  |
| 6 | `vigencia_fin` | `date` | YES |  |
| 7 | `monto_mxn` | `numeric` | NO | 200 |
| 8 | `enlace_pago` | `text` | YES |  |
| 9 | `referencia_pasarela` | `text` | YES |  |
| 10 | `created_at` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (id)
**FK:** `suscripcion_negocio_id_fkey` FOREIGN KEY (negocio_id) REFERENCES negocio(id) ON DELETE CASCADE
**Checks:**
- `ck_suscripcion_vigencia` CHECK (((vigencia_fin IS NULL) OR (vigencia_inicio IS NULL) OR (vigencia_fin >= vigencia_inicio)))
**Índices:** `suscripcion_pkey`; `uq_suscripcion_activa_por_negocio`; `uq_suscripcion_referencia`

### `sync_operacion`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `op_id` | `uuid` | NO |  |
| 2 | `usuario_id` | `uuid` | NO |  |
| 3 | `tipo` | `text` | NO |  |
| 4 | `estado` | `text` | NO |  |
| 5 | `resultado` | `jsonb` | YES |  |
| 6 | `motivo_rechazo` | `text` | YES |  |
| 7 | `ocurrido_en` | `timestamp with time zone` | YES |  |
| 8 | `recibido_en` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (op_id)
**FK:** `sync_operacion_usuario_id_fkey` FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
**Checks:**
- `ck_sync_operacion_estado` CHECK ((estado = ANY (ARRAY['ok'::text, 'rechazada'::text])))
**Índices:** `idx_sync_operacion_usuario`; `sync_operacion_pkey`

### `tarifa`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `ficha_id` | `uuid` | NO |  |
| 3 | `nombre` | `text` | NO |  |
| 4 | `tipo_persona` | `text` | NO |  |
| 5 | `precio` | `numeric` | NO |  |
| 6 | `moneda` | `char` | NO | 'MXN'::bpchar |
| 7 | `unidad` | `text` | NO | 'persona'::text |
| 8 | `condiciones` | `text` | YES |  |
| 9 | `vigencia_inicio` | `date` | YES |  |
| 10 | `vigencia_fin` | `date` | YES |  |
| 11 | `es_base` | `boolean` | NO | false |

**PK:** PRIMARY KEY (id)
**FK:** `tarifa_ficha_id_fkey` FOREIGN KEY (ficha_id) REFERENCES ficha(id) ON DELETE CASCADE
**Checks:**
- `ck_tarifa_vigencia` CHECK (((vigencia_fin IS NULL) OR (vigencia_inicio IS NULL) OR (vigencia_fin >= vigencia_inicio)))
- `tarifa_precio_check` CHECK ((precio >= (0)::numeric))
- `tarifa_tipo_persona_check` CHECK ((tipo_persona = ANY (ARRAY['adulto'::text, 'nino'::text, 'estudiante'::text, 'inapam'::text, 'general'::text])))
- `tarifa_unidad_check` CHECK ((unidad = ANY (ARRAY['persona'::text, 'vehiculo'::text, 'grupo'::text])))
**Índices:** `idx_tarifa_ficha`; `tarifa_pkey`; `uq_tarifa_base_ficha`

### `traslado`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `origen_id` | `uuid` | NO |  |
| 2 | `destino_id` | `uuid` | NO |  |
| 3 | `perfil` | `text` | NO |  |
| 4 | `distancia_m` | `integer` | YES |  |
| 5 | `duracion_s` | `integer` | YES |  |
| 6 | `ruta` | `geometry` | YES |  |
| 7 | `polyline` | `text` | YES |  |
| 8 | `proveedor` | `text` | YES |  |
| 9 | `version_red` | `text` | YES |  |
| 10 | `obsoleto` | `boolean` | NO | false |
| 11 | `calculado_en` | `timestamp with time zone` | YES |  |

**PK:** PRIMARY KEY (origen_id, destino_id, perfil)
**FK:** `fk_traslado_destino` FOREIGN KEY (destino_id) REFERENCES poi(ficha_id) ON DELETE CASCADE; `fk_traslado_origen` FOREIGN KEY (origen_id) REFERENCES poi(ficha_id) ON DELETE CASCADE
**Checks:**
- `ck_traslado_origen_destino` CHECK ((origen_id <> destino_id))
- `ck_traslado_perfil` CHECK ((perfil = ANY (ARRAY['auto'::text, 'caminando'::text, 'bicicleta'::text])))
- `traslado_distancia_m_check` CHECK (((distancia_m IS NULL) OR (distancia_m >= 0)))
- `traslado_duracion_s_check` CHECK (((duracion_s IS NULL) OR (duracion_s >= 0)))
**Índices:** `idx_traslado_obsoleto`; `idx_traslado_sin_trazo`; `pk_traslado`

### `usuario`

| # | Columna | Tipo | Nulo | Default |
|---:|---|---|---|---|
| 1 | `id` | `uuid` | NO | gen_random_uuid() |
| 2 | `nombre` | `varchar` | NO |  |
| 3 | `correo` | `citext` | NO |  |
| 4 | `hash_password` | `text` | YES |  |
| 5 | `proveedor_auth` | `text` | NO | 'local'::text |
| 6 | `proveedor_id` | `text` | YES |  |
| 7 | `roles` | `rol_usuario[]` | NO | ARRAY['explorador'::rol_usuario] |
| 8 | `modo_activo` | `rol_usuario` | NO | 'explorador'::rol_usuario |
| 9 | `reputacion` | `numeric` | NO | 0 |
| 10 | `puntos` | `integer` | NO | 0 |
| 11 | `perfil_verificado` | `boolean` | NO | false |
| 12 | `estado` | `estado_cuenta` | NO | 'activa'::estado_cuenta |
| 13 | `acepto_aviso_en` | `timestamp with time zone` | NO |  |
| 14 | `fecha_registro` | `timestamp with time zone` | NO | now() |
| 15 | `updated_at` | `timestamp with time zone` | NO | now() |

**PK:** PRIMARY KEY (id)
**Únicos:** `uq_usuario_correo` UNIQUE (correo)
**Checks:**
- `ck_usuario_modo_en_roles` CHECK ((modo_activo = ANY (roles)))
- `ck_usuario_password` CHECK (((hash_password IS NOT NULL) OR (proveedor_auth <> 'local'::text)))
- `ck_usuario_proveedor` CHECK ((proveedor_auth = ANY (ARRAY['local'::text, 'google'::text, 'apple'::text])))
- `ck_usuario_puntos` CHECK ((puntos >= 0))
- `ck_usuario_reputacion` CHECK (((reputacion >= (0)::numeric) AND (reputacion <= (5)::numeric)))
**Índices:** `uq_usuario_correo`; `uq_usuario_proveedor`; `usuario_pkey`

## Vistas

- `v_traslados_faltantes`

## Funciones

- `_postgis_check_library_version()` → `boolean`
- `_postgis_deprecate()` → `void`
- `_postgis_index_extent()` → `USER-DEFINED`
- `_postgis_join_selectivity()` → `double precision`
- `_postgis_pgsql_version()` → `text`
- `_postgis_scripts_pgsql_version()` → `text`
- `_postgis_scripts_version_cmp_key()` → `ARRAY`
- `_postgis_selectivity()` → `double precision`
- `_postgis_stats()` → `text`
- `_st_3ddfullywithin()` → `boolean`
- `_st_3ddwithin()` → `boolean`
- `_st_3dintersects()` → `boolean`
- `_st_asgml()` → `text`
- `_st_asx3d()` → `text`
- `_st_bestsrid()` → `integer`
- `_st_bestsrid()` → `integer`
- `_st_contains()` → `boolean`
- `_st_containsproperly()` → `boolean`
- `_st_coveredby()` → `boolean`
- `_st_coveredby()` → `boolean`
- `_st_covers()` → `boolean`
- `_st_covers()` → `boolean`
- `_st_crosses()` → `boolean`
- `_st_dfullywithin()` → `boolean`
- `_st_distancetree()` → `double precision`
- `_st_distancetree()` → `double precision`
- `_st_distanceuncached()` → `double precision`
- `_st_distanceuncached()` → `double precision`
- `_st_distanceuncached()` → `double precision`
- `_st_dwithin()` → `boolean`
- `_st_dwithin()` → `boolean`
- `_st_dwithinuncached()` → `boolean`
- `_st_dwithinuncached()` → `boolean`
- `_st_equals()` → `boolean`
- `_st_expand()` → `USER-DEFINED`
- `_st_geomfromgml()` → `USER-DEFINED`
- `_st_intersects()` → `boolean`
- `_st_linecrossingdirection()` → `integer`
- `_st_longestline()` → `USER-DEFINED`
- `_st_maxdistance()` → `double precision`
- `_st_orderingequals()` → `boolean`
- `_st_overlaps()` → `boolean`
- `_st_pointoutside()` → `USER-DEFINED`
- `_st_sortablehash()` → `bigint`
- `_st_touches()` → `boolean`
- `_st_voronoi()` → `USER-DEFINED`
- `_st_within()` → `boolean`
- `addgeometrycolumn()` → `text`
- `addgeometrycolumn()` → `text`
- `addgeometrycolumn()` → `text`
- `armor()` → `text`
- `armor()` → `text`
- `asignar_destino_poi()` → `trigger`
- `box()` → `box`
- `box()` → `box`
- `box2d()` → `USER-DEFINED`
- `box2d()` → `USER-DEFINED`
- `box2d_in()` → `USER-DEFINED`
- `box2d_out()` → `cstring`
- `box2df_in()` → `USER-DEFINED`
- `box2df_out()` → `cstring`
- `box3d()` → `USER-DEFINED`
- `box3d()` → `USER-DEFINED`
- `box3d_in()` → `USER-DEFINED`
- `box3d_out()` → `cstring`
- `box3dtobox()` → `box`
- `bytea()` → `bytea`
- `bytea()` → `bytea`
- `citext()` → `USER-DEFINED`
- `citext()` → `USER-DEFINED`
- `citext()` → `USER-DEFINED`
- `citext_cmp()` → `integer`
- `citext_eq()` → `boolean`
- `citext_ge()` → `boolean`
- `citext_gt()` → `boolean`
- `citext_hash()` → `integer`
- `citext_hash_extended()` → `bigint`
- `citext_larger()` → `USER-DEFINED`
- `citext_le()` → `boolean`
- `citext_lt()` → `boolean`
- `citext_ne()` → `boolean`
- `citext_pattern_cmp()` → `integer`
- `citext_pattern_ge()` → `boolean`
- `citext_pattern_gt()` → `boolean`
- `citext_pattern_le()` → `boolean`
- `citext_pattern_lt()` → `boolean`
- `citext_smaller()` → `USER-DEFINED`
- `citextin()` → `USER-DEFINED`
- `citextout()` → `cstring`
- `citextrecv()` → `USER-DEFINED`
- `citextsend()` → `bytea`
- `contains_2d()` → `boolean`
- `contains_2d()` → `boolean`
- `contains_2d()` → `boolean`
- `crypt()` → `text`
- `dearmor()` → `bytea`
- `decrypt()` → `bytea`
- `decrypt_iv()` → `bytea`
- `digest()` → `bytea`
- `digest()` → `bytea`
- `dropgeometrycolumn()` → `text`
- `dropgeometrycolumn()` → `text`
- `dropgeometrycolumn()` → `text`
- `dropgeometrytable()` → `text`
- `dropgeometrytable()` → `text`
- `dropgeometrytable()` → `text`
- `encrypt()` → `bytea`
- `encrypt_iv()` → `bytea`
- `equals()` → `boolean`
- `find_srid()` → `integer`
- `fotos_de_lugar()` → `ARRAY`
- `gen_random_bytes()` → `bytea`
- `gen_random_uuid()` → `uuid`
- `gen_salt()` → `text`
- `gen_salt()` → `text`
- `geog_brin_inclusion_add_value()` → `boolean`
- `geog_brin_inclusion_merge()` → `internal`
- `geog_brin_inclusion_mergeable()` → `boolean`
- `geography()` → `USER-DEFINED`
- `geography()` → `USER-DEFINED`
- `geography()` → `USER-DEFINED`
- `geography_analyze()` → `boolean`
- `geography_cmp()` → `integer`
- `geography_distance_knn()` → `double precision`
- `geography_eq()` → `boolean`
- `geography_ge()` → `boolean`
- `geography_gist_compress()` → `internal`
- `geography_gist_consistent()` → `boolean`
- `geography_gist_decompress()` → `internal`
- `geography_gist_distance()` → `double precision`
- `geography_gist_penalty()` → `internal`
- `geography_gist_picksplit()` → `internal`
- `geography_gist_same()` → `internal`
- `geography_gist_union()` → `internal`
- `geography_gt()` → `boolean`
- `geography_in()` → `USER-DEFINED`
- `geography_le()` → `boolean`
- `geography_lt()` → `boolean`
- `geography_out()` → `cstring`
- `geography_overlaps()` → `boolean`
- `geography_recv()` → `USER-DEFINED`
- `geography_send()` → `bytea`
- `geography_spgist_choose_nd()` → `void`
- `geography_spgist_compress_nd()` → `internal`
- `geography_spgist_config_nd()` → `void`
- `geography_spgist_inner_consistent_nd()` → `void`
- `geography_spgist_leaf_consistent_nd()` → `boolean`
- `geography_spgist_picksplit_nd()` → `void`
- `geography_typmod_in()` → `integer`
- `geography_typmod_out()` → `cstring`
- `geom2d_brin_inclusion_add_value()` → `boolean`
- `geom2d_brin_inclusion_merge()` → `internal`
- `geom3d_brin_inclusion_add_value()` → `boolean`
- `geom3d_brin_inclusion_merge()` → `internal`
- `geom3d_brin_inclusion_mergeable()` → `boolean`
- `geom4d_brin_inclusion_add_value()` → `boolean`
- `geom4d_brin_inclusion_merge()` → `internal`
- `geom4d_brin_inclusion_mergeable()` → `boolean`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry()` → `USER-DEFINED`
- `geometry_above()` → `boolean`
- `geometry_analyze()` → `boolean`
- `geometry_below()` → `boolean`
- `geometry_cmp()` → `integer`
- `geometry_contained_3d()` → `boolean`
- `geometry_contains()` → `boolean`
- `geometry_contains_3d()` → `boolean`
- `geometry_contains_nd()` → `boolean`
- `geometry_distance_box()` → `double precision`
- `geometry_distance_centroid()` → `double precision`
- `geometry_distance_centroid_nd()` → `double precision`
- `geometry_distance_cpa()` → `double precision`
- `geometry_eq()` → `boolean`
- `geometry_ge()` → `boolean`
- `geometry_gist_compress_2d()` → `internal`
- `geometry_gist_compress_nd()` → `internal`
- `geometry_gist_consistent_2d()` → `boolean`
- `geometry_gist_consistent_nd()` → `boolean`
- `geometry_gist_decompress_2d()` → `internal`
- `geometry_gist_decompress_nd()` → `internal`
- `geometry_gist_distance_2d()` → `double precision`
- `geometry_gist_distance_nd()` → `double precision`
- `geometry_gist_penalty_2d()` → `internal`
- `geometry_gist_penalty_nd()` → `internal`
- `geometry_gist_picksplit_2d()` → `internal`
- `geometry_gist_picksplit_nd()` → `internal`
- `geometry_gist_same_2d()` → `internal`
- `geometry_gist_same_nd()` → `internal`
- `geometry_gist_sortsupport_2d()` → `void`
- `geometry_gist_union_2d()` → `internal`
- `geometry_gist_union_nd()` → `internal`
- `geometry_gt()` → `boolean`
- `geometry_hash()` → `integer`
- `geometry_in()` → `USER-DEFINED`
- `geometry_le()` → `boolean`
- `geometry_left()` → `boolean`
- `geometry_lt()` → `boolean`
- `geometry_neq()` → `boolean`
- `geometry_out()` → `cstring`
- `geometry_overabove()` → `boolean`
- `geometry_overbelow()` → `boolean`
- `geometry_overlaps()` → `boolean`
- `geometry_overlaps_3d()` → `boolean`
- `geometry_overlaps_nd()` → `boolean`
- `geometry_overleft()` → `boolean`
- `geometry_overright()` → `boolean`
- `geometry_recv()` → `USER-DEFINED`
- `geometry_right()` → `boolean`
- `geometry_same()` → `boolean`
- `geometry_same_3d()` → `boolean`
- `geometry_same_nd()` → `boolean`
- `geometry_send()` → `bytea`
- `geometry_sortsupport()` → `void`
- `geometry_spgist_choose_2d()` → `void`
- `geometry_spgist_choose_3d()` → `void`
- `geometry_spgist_choose_nd()` → `void`
- `geometry_spgist_compress_2d()` → `internal`
- `geometry_spgist_compress_3d()` → `internal`
- `geometry_spgist_compress_nd()` → `internal`
- `geometry_spgist_config_2d()` → `void`
- `geometry_spgist_config_3d()` → `void`
- `geometry_spgist_config_nd()` → `void`
- `geometry_spgist_inner_consistent_2d()` → `void`
- `geometry_spgist_inner_consistent_3d()` → `void`
- `geometry_spgist_inner_consistent_nd()` → `void`
- `geometry_spgist_leaf_consistent_2d()` → `boolean`
- `geometry_spgist_leaf_consistent_3d()` → `boolean`
- `geometry_spgist_leaf_consistent_nd()` → `boolean`
- `geometry_spgist_picksplit_2d()` → `void`
- `geometry_spgist_picksplit_3d()` → `void`
- `geometry_spgist_picksplit_nd()` → `void`
- `geometry_typmod_in()` → `integer`
- `geometry_typmod_out()` → `cstring`
- `geometry_within()` → `boolean`
- `geometry_within_nd()` → `boolean`
- `geometrytype()` → `text`
- `geometrytype()` → `text`
- `geomfromewkb()` → `USER-DEFINED`
- `geomfromewkt()` → `USER-DEFINED`
- `get_proj4_from_srid()` → `text`
- `gidx_in()` → `USER-DEFINED`
- `gidx_out()` → `cstring`
- `gin_extract_query_trgm()` → `internal`
- `gin_extract_value_trgm()` → `internal`
- `gin_trgm_consistent()` → `boolean`
- `gin_trgm_triconsistent()` → `"char"`
- `gserialized_gist_joinsel_2d()` → `double precision`
- `gserialized_gist_joinsel_nd()` → `double precision`
- `gserialized_gist_sel_2d()` → `double precision`
- `gserialized_gist_sel_nd()` → `double precision`
- `gtrgm_compress()` → `internal`
- `gtrgm_consistent()` → `boolean`
- `gtrgm_decompress()` → `internal`
- `gtrgm_distance()` → `double precision`
- `gtrgm_in()` → `USER-DEFINED`
- `gtrgm_options()` → `void`
- `gtrgm_out()` → `cstring`
- `gtrgm_penalty()` → `internal`
- `gtrgm_picksplit()` → `internal`
- `gtrgm_same()` → `internal`
- `gtrgm_union()` → `USER-DEFINED`
- `hmac()` → `bytea`
- `hmac()` → `bytea`
- `horario_de_lugar()` → `jsonb`
- `imagen_de_lugar()` → `text`
- `is_contained_2d()` → `boolean`
- `is_contained_2d()` → `boolean`
- `is_contained_2d()` → `boolean`
- `json()` → `json`
- `jsonb()` → `jsonb`
- `marcar_traslados_obsoletos()` → `trigger`
- `max()` → `USER-DEFINED`
- `min()` → `USER-DEFINED`
- `overlaps_2d()` → `boolean`
- `overlaps_2d()` → `boolean`
- `overlaps_2d()` → `boolean`
- `overlaps_geog()` → `boolean`
- `overlaps_geog()` → `boolean`
- `overlaps_geog()` → `boolean`
- `overlaps_nd()` → `boolean`
- `overlaps_nd()` → `boolean`
- `overlaps_nd()` → `boolean`
- `path()` → `path`
- `pgis_asflatgeobuf_finalfn()` → `bytea`
- `pgis_asflatgeobuf_transfn()` → `internal`
- `pgis_asflatgeobuf_transfn()` → `internal`
- `pgis_asflatgeobuf_transfn()` → `internal`
- `pgis_asgeobuf_finalfn()` → `bytea`
- `pgis_asgeobuf_transfn()` → `internal`
- `pgis_asgeobuf_transfn()` → `internal`
- `pgis_asmvt_combinefn()` → `internal`
- `pgis_asmvt_deserialfn()` → `internal`
- `pgis_asmvt_finalfn()` → `bytea`
- `pgis_asmvt_serialfn()` → `bytea`
- `pgis_asmvt_transfn()` → `internal`
- `pgis_asmvt_transfn()` → `internal`
- `pgis_asmvt_transfn()` → `internal`
- `pgis_asmvt_transfn()` → `internal`
- `pgis_asmvt_transfn()` → `internal`
- `pgis_geometry_accum_transfn()` → `internal`
- `pgis_geometry_accum_transfn()` → `internal`
- `pgis_geometry_accum_transfn()` → `internal`
- `pgis_geometry_clusterintersecting_finalfn()` → `ARRAY`
- `pgis_geometry_clusterwithin_finalfn()` → `ARRAY`
- `pgis_geometry_collect_finalfn()` → `USER-DEFINED`
- `pgis_geometry_coverageunion_finalfn()` → `USER-DEFINED`
- `pgis_geometry_makeline_finalfn()` → `USER-DEFINED`
- `pgis_geometry_polygonize_finalfn()` → `USER-DEFINED`
- `pgis_geometry_union_parallel_combinefn()` → `internal`
- `pgis_geometry_union_parallel_deserialfn()` → `internal`
- `pgis_geometry_union_parallel_finalfn()` → `USER-DEFINED`
- `pgis_geometry_union_parallel_serialfn()` → `bytea`
- `pgis_geometry_union_parallel_transfn()` → `internal`
- `pgis_geometry_union_parallel_transfn()` → `internal`
- `pgp_armor_headers()` → `record`
- `pgp_key_id()` → `text`
- `pgp_pub_decrypt()` → `text`
- `pgp_pub_decrypt()` → `text`
- `pgp_pub_decrypt()` → `text`
- `pgp_pub_decrypt_bytea()` → `bytea`
- `pgp_pub_decrypt_bytea()` → `bytea`
- `pgp_pub_decrypt_bytea()` → `bytea`
- `pgp_pub_encrypt()` → `bytea`
- `pgp_pub_encrypt()` → `bytea`
- `pgp_pub_encrypt_bytea()` → `bytea`
- `pgp_pub_encrypt_bytea()` → `bytea`
- `pgp_sym_decrypt()` → `text`
- `pgp_sym_decrypt()` → `text`
- `pgp_sym_decrypt_bytea()` → `bytea`
- `pgp_sym_decrypt_bytea()` → `bytea`
- `pgp_sym_encrypt()` → `bytea`
- `pgp_sym_encrypt()` → `bytea`
- `pgp_sym_encrypt_bytea()` → `bytea`
- `pgp_sym_encrypt_bytea()` → `bytea`
- `point()` → `point`
- `polygon()` → `polygon`
- `populate_geometry_columns()` → `text`
- `populate_geometry_columns()` → `integer`
- `postgis_addbbox()` → `USER-DEFINED`
- `postgis_cache_bbox()` → `trigger`
- `postgis_constraint_dims()` → `integer`
- `postgis_constraint_srid()` → `integer`
- `postgis_constraint_type()` → `character varying`
- `postgis_dropbbox()` → `USER-DEFINED`
- `postgis_extensions_upgrade()` → `text`
- `postgis_full_version()` → `text`
- `postgis_geos_compiled_version()` → `text`
- `postgis_geos_noop()` → `USER-DEFINED`
- `postgis_geos_version()` → `text`
- `postgis_getbbox()` → `USER-DEFINED`
- `postgis_hasbbox()` → `boolean`
- `postgis_index_supportfn()` → `internal`
- `postgis_lib_build_date()` → `text`
- `postgis_lib_revision()` → `text`
- `postgis_lib_version()` → `text`
- `postgis_libjson_version()` → `text`
- `postgis_liblwgeom_version()` → `text`
- `postgis_libprotobuf_version()` → `text`
- `postgis_libxml_version()` → `text`
- `postgis_noop()` → `USER-DEFINED`
- `postgis_proj_compiled_version()` → `text`
- `postgis_proj_version()` → `text`
- `postgis_scripts_build_date()` → `text`
- `postgis_scripts_installed()` → `text`
- `postgis_scripts_released()` → `text`
- `postgis_srs()` → `record`
- `postgis_srs_all()` → `record`
- `postgis_srs_codes()` → `text`
- `postgis_srs_search()` → `record`
- `postgis_svn_version()` → `text`
- `postgis_transform_geometry()` → `USER-DEFINED`
- `postgis_transform_pipeline_geometry()` → `USER-DEFINED`
- `postgis_type_name()` → `character varying`
- `postgis_typmod_dims()` → `integer`
- `postgis_typmod_srid()` → `integer`
- `postgis_typmod_type()` → `text`
- `postgis_version()` → `text`
- `postgis_wagyu_version()` → `text`
- `recalcular_calificacion()` → `void`
- `recalcular_duracion_observada()` → `void`
- `recalcular_duracion_observada_trigger()` → `trigger`
- `regexp_match()` → `ARRAY`
- `regexp_match()` → `ARRAY`
- `regexp_matches()` → `ARRAY`
- `regexp_matches()` → `ARRAY`
- `regexp_replace()` → `text`
- `regexp_replace()` → `text`
- `regexp_split_to_array()` → `ARRAY`
- `regexp_split_to_array()` → `ARRAY`
- `regexp_split_to_table()` → `text`
- `regexp_split_to_table()` → `text`
- `replace()` → `text`
- `set_actividad_actualizado_en()` → `trigger`
- `set_config_generador_actualizado_en()` → `trigger`
- `set_ficha_actualizado_en()` → `trigger`
- `set_limit()` → `real`
- `set_prestador_actualizado_en()` → `trigger`
- `set_servicio_actualizado_en()` → `trigger`
- `set_updated_at()` → `trigger`
- `show_limit()` → `real`
- `show_trgm()` → `ARRAY`
- `similarity()` → `real`
- `similarity_dist()` → `real`
- `similarity_op()` → `boolean`
- `sincronizar_ficha_desde_lugar()` → `trigger`
- `spheroid_in()` → `USER-DEFINED`
- `spheroid_out()` → `cstring`
- `split_part()` → `text`
- `st_3dclosestpoint()` → `USER-DEFINED`
- `st_3ddfullywithin()` → `boolean`
- `st_3ddistance()` → `double precision`
- `st_3ddwithin()` → `boolean`
- `st_3dextent()` → `USER-DEFINED`
- `st_3dinterpolatepoint()` → `double precision`
- `st_3dintersects()` → `boolean`
- `st_3dlength()` → `double precision`
- `st_3dlineinterpolatepoint()` → `USER-DEFINED`
- `st_3dlongestline()` → `USER-DEFINED`
- `st_3dmakebox()` → `USER-DEFINED`
- `st_3dmaxdistance()` → `double precision`
- `st_3dperimeter()` → `double precision`
- `st_3dshortestline()` → `USER-DEFINED`
- `st_addmeasure()` → `USER-DEFINED`
- `st_addpoint()` → `USER-DEFINED`
- `st_addpoint()` → `USER-DEFINED`
- `st_affine()` → `USER-DEFINED`
- `st_affine()` → `USER-DEFINED`
- `st_angle()` → `double precision`
- `st_angle()` → `double precision`
- `st_area()` → `double precision`
- `st_area()` → `double precision`
- `st_area()` → `double precision`
- `st_area2d()` → `double precision`
- `st_asbinary()` → `bytea`
- `st_asbinary()` → `bytea`
- `st_asbinary()` → `bytea`
- `st_asbinary()` → `bytea`
- `st_asencodedpolyline()` → `text`
- `st_asewkb()` → `bytea`
- `st_asewkb()` → `bytea`
- `st_asewkt()` → `text`
- `st_asewkt()` → `text`
- `st_asewkt()` → `text`
- `st_asewkt()` → `text`
- `st_asewkt()` → `text`
- `st_asflatgeobuf()` → `bytea`
- `st_asflatgeobuf()` → `bytea`
- `st_asflatgeobuf()` → `bytea`
- `st_asgeobuf()` → `bytea`
- `st_asgeobuf()` → `bytea`
- `st_asgeojson()` → `text`
- `st_asgeojson()` → `text`
- `st_asgeojson()` → `text`
- `st_asgeojson()` → `text`
- `st_asgml()` → `text`
- `st_asgml()` → `text`
- `st_asgml()` → `text`
- `st_asgml()` → `text`
- `st_asgml()` → `text`
- `st_ashexewkb()` → `text`
- `st_ashexewkb()` → `text`
- `st_askml()` → `text`
- `st_askml()` → `text`
- `st_askml()` → `text`
- `st_aslatlontext()` → `text`
- `st_asmarc21()` → `text`
- `st_asmvt()` → `bytea`
- `st_asmvt()` → `bytea`
- `st_asmvt()` → `bytea`
- `st_asmvt()` → `bytea`
- `st_asmvt()` → `bytea`
- `st_asmvtgeom()` → `USER-DEFINED`
- `st_assvg()` → `text`
- `st_assvg()` → `text`
- `st_assvg()` → `text`
- `st_astext()` → `text`
- `st_astext()` → `text`
- `st_astext()` → `text`
- `st_astext()` → `text`
- `st_astext()` → `text`
- `st_astwkb()` → `bytea`
- `st_astwkb()` → `bytea`
- `st_asx3d()` → `text`
- `st_azimuth()` → `double precision`
- `st_azimuth()` → `double precision`
- `st_bdmpolyfromtext()` → `USER-DEFINED`
- `st_bdpolyfromtext()` → `USER-DEFINED`
- `st_boundary()` → `USER-DEFINED`
- `st_boundingdiagonal()` → `USER-DEFINED`
- `st_box2dfromgeohash()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buffer()` → `USER-DEFINED`
- `st_buildarea()` → `USER-DEFINED`
- `st_catmullromsmoothing()` → `USER-DEFINED`
- `st_centroid()` → `USER-DEFINED`
- `st_centroid()` → `USER-DEFINED`
- `st_centroid()` → `USER-DEFINED`
- `st_chaikinsmoothing()` → `USER-DEFINED`
- `st_cleangeometry()` → `USER-DEFINED`
- `st_clipbybox2d()` → `USER-DEFINED`
- `st_closestpoint()` → `USER-DEFINED`
- `st_closestpoint()` → `USER-DEFINED`
- `st_closestpoint()` → `USER-DEFINED`
- `st_closestpointofapproach()` → `double precision`
- `st_clusterdbscan()` → `integer`
- `st_clusterintersecting()` → `ARRAY`
- `st_clusterintersecting()` → `ARRAY`
- `st_clusterintersectingwin()` → `integer`
- `st_clusterkmeans()` → `integer`
- `st_clusterrelatewin()` → `integer`
- `st_clusterwithin()` → `ARRAY`
- `st_clusterwithin()` → `ARRAY`
- `st_clusterwithinwin()` → `integer`
- `st_collect()` → `USER-DEFINED`
- `st_collect()` → `USER-DEFINED`
- `st_collect()` → `USER-DEFINED`
- `st_collectionextract()` → `USER-DEFINED`
- `st_collectionextract()` → `USER-DEFINED`
- `st_collectionhomogenize()` → `USER-DEFINED`
- `st_combinebbox()` → `USER-DEFINED`
- `st_combinebbox()` → `USER-DEFINED`
- `st_combinebbox()` → `USER-DEFINED`
- `st_concavehull()` → `USER-DEFINED`
- `st_contains()` → `boolean`
- `st_containsproperly()` → `boolean`
- `st_controlpoints()` → `USER-DEFINED`
- `st_convexhull()` → `USER-DEFINED`
- `st_coorddim()` → `smallint`
- `st_coverageclean()` → `USER-DEFINED`
- `st_coverageedges()` → `USER-DEFINED`
- `st_coverageedges()` → `USER-DEFINED`
- `st_coverageinvalidedges()` → `USER-DEFINED`
- `st_coveragesimplify()` → `USER-DEFINED`
- `st_coverageunion()` → `USER-DEFINED`
- `st_coverageunion()` → `USER-DEFINED`
- `st_coveredby()` → `boolean`
- `st_coveredby()` → `boolean`
- `st_coveredby()` → `boolean`
- `st_covers()` → `boolean`
- `st_covers()` → `boolean`
- `st_covers()` → `boolean`
- `st_cpawithin()` → `boolean`
- `st_crosses()` → `boolean`
- `st_curven()` → `USER-DEFINED`
- `st_curvetoline()` → `USER-DEFINED`
- `st_degree()` → `integer`
- `st_delaunaytriangles()` → `USER-DEFINED`
- `st_dfullywithin()` → `boolean`
- `st_difference()` → `USER-DEFINED`
- `st_dimension()` → `integer`
- `st_disjoint()` → `boolean`
- `st_distance()` → `double precision`
- `st_distance()` → `double precision`
- `st_distance()` → `double precision`
- `st_distancecpa()` → `double precision`
- `st_distancesphere()` → `double precision`
- `st_distancesphere()` → `double precision`
- `st_distancespheroid()` → `double precision`
- `st_distancespheroid()` → `double precision`
- `st_dump()` → `USER-DEFINED`
- `st_dumppoints()` → `USER-DEFINED`
- `st_dumprings()` → `USER-DEFINED`
- `st_dumpsegments()` → `USER-DEFINED`
- `st_dwithin()` → `boolean`
- `st_dwithin()` → `boolean`
- `st_dwithin()` → `boolean`
- `st_endm()` → `double precision`
- `st_endpoint()` → `USER-DEFINED`
- `st_envelope()` → `USER-DEFINED`
- `st_equals()` → `boolean`
- `st_estimatedextent()` → `USER-DEFINED`
- `st_estimatedextent()` → `USER-DEFINED`
- `st_estimatedextent()` → `USER-DEFINED`
- `st_evaluate()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_expand()` → `USER-DEFINED`
- `st_extent()` → `USER-DEFINED`
- `st_exteriorring()` → `USER-DEFINED`
- `st_filterbym()` → `USER-DEFINED`
- `st_findextent()` → `USER-DEFINED`
- `st_findextent()` → `USER-DEFINED`
- `st_flipcoordinates()` → `USER-DEFINED`
- `st_force2d()` → `USER-DEFINED`
- `st_force3d()` → `USER-DEFINED`
- `st_force3dm()` → `USER-DEFINED`
- `st_force3dz()` → `USER-DEFINED`
- `st_force4d()` → `USER-DEFINED`
- `st_forcecollection()` → `USER-DEFINED`
- `st_forcecurve()` → `USER-DEFINED`
- `st_forcepolygonccw()` → `USER-DEFINED`
- `st_forcepolygoncw()` → `USER-DEFINED`
- `st_forcerhr()` → `USER-DEFINED`
- `st_forcesfs()` → `USER-DEFINED`
- `st_forcesfs()` → `USER-DEFINED`
- `st_frechetdistance()` → `double precision`
- `st_fromflatgeobuf()` → `anyelement`
- `st_fromflatgeobuftotable()` → `void`
- `st_generatepoints()` → `USER-DEFINED`
- `st_generatepoints()` → `USER-DEFINED`
- `st_geogfromtext()` → `USER-DEFINED`
- `st_geogfromwkb()` → `USER-DEFINED`
- `st_geographyfromtext()` → `USER-DEFINED`
- `st_geohash()` → `text`
- `st_geohash()` → `text`
- `st_geomcollfromtext()` → `USER-DEFINED`
- `st_geomcollfromtext()` → `USER-DEFINED`
- `st_geomcollfromwkb()` → `USER-DEFINED`
- `st_geomcollfromwkb()` → `USER-DEFINED`
- `st_geometricmedian()` → `USER-DEFINED`
- `st_geometryfromtext()` → `USER-DEFINED`
- `st_geometryfromtext()` → `USER-DEFINED`
- `st_geometryn()` → `USER-DEFINED`
- `st_geometrytype()` → `text`
- `st_geomfromewkb()` → `USER-DEFINED`
- `st_geomfromewkt()` → `USER-DEFINED`
- `st_geomfromgeohash()` → `USER-DEFINED`
- `st_geomfromgeojson()` → `USER-DEFINED`
- `st_geomfromgeojson()` → `USER-DEFINED`
- `st_geomfromgeojson()` → `USER-DEFINED`
- `st_geomfromgml()` → `USER-DEFINED`
- `st_geomfromgml()` → `USER-DEFINED`
- `st_geomfromkml()` → `USER-DEFINED`
- `st_geomfrommarc21()` → `USER-DEFINED`
- `st_geomfromtext()` → `USER-DEFINED`
- `st_geomfromtext()` → `USER-DEFINED`
- `st_geomfromtwkb()` → `USER-DEFINED`
- `st_geomfromwkb()` → `USER-DEFINED`
- `st_geomfromwkb()` → `USER-DEFINED`
- `st_gmltosql()` → `USER-DEFINED`
- `st_gmltosql()` → `USER-DEFINED`
- `st_hasarc()` → `boolean`
- `st_hasm()` → `boolean`
- `st_hasz()` → `boolean`
- `st_hausdorffdistance()` → `double precision`
- `st_hausdorffdistance()` → `double precision`
- `st_hexagon()` → `USER-DEFINED`
- `st_hexagongrid()` → `record`
- `st_interiorringn()` → `USER-DEFINED`
- `st_interpolatepoint()` → `double precision`
- `st_intersection()` → `USER-DEFINED`
- `st_intersection()` → `USER-DEFINED`
- `st_intersection()` → `USER-DEFINED`
- `st_intersects()` → `boolean`
- `st_intersects()` → `boolean`
- `st_intersects()` → `boolean`
- `st_inversetransformpipeline()` → `USER-DEFINED`
- `st_isclosed()` → `boolean`
- `st_iscollection()` → `boolean`
- `st_isempty()` → `boolean`
- `st_isnurbscurve()` → `boolean`
- `st_ispolygonccw()` → `boolean`
- `st_ispolygoncw()` → `boolean`
- `st_isring()` → `boolean`
- `st_issimple()` → `boolean`
- `st_issimpledetail()` → `record`
- `st_isvalid()` → `boolean`
- `st_isvalid()` → `boolean`
- `st_isvaliddetail()` → `USER-DEFINED`
- `st_isvalidreason()` → `text`
- `st_isvalidreason()` → `text`
- `st_isvalidtrajectory()` → `boolean`
- `st_knots()` → `ARRAY`
- `st_largestemptycircle()` → `record`
- `st_length()` → `double precision`
- `st_length()` → `double precision`
- `st_length()` → `double precision`
- `st_length2d()` → `double precision`
- `st_length2dspheroid()` → `double precision`
- `st_lengthspheroid()` → `double precision`
- `st_letters()` → `USER-DEFINED`
- `st_linecrossingdirection()` → `integer`
- `st_lineextend()` → `USER-DEFINED`
- `st_linefromencodedpolyline()` → `USER-DEFINED`
- `st_linefrommultipoint()` → `USER-DEFINED`
- `st_linefromtext()` → `USER-DEFINED`
- `st_linefromtext()` → `USER-DEFINED`
- `st_linefromwkb()` → `USER-DEFINED`
- `st_linefromwkb()` → `USER-DEFINED`
- `st_lineinterpolatepoint()` → `USER-DEFINED`
- `st_lineinterpolatepoint()` → `USER-DEFINED`
- `st_lineinterpolatepoint()` → `USER-DEFINED`
- `st_lineinterpolatepoints()` → `USER-DEFINED`
- `st_lineinterpolatepoints()` → `USER-DEFINED`
- `st_lineinterpolatepoints()` → `USER-DEFINED`
- `st_linelocatepoint()` → `double precision`
- `st_linelocatepoint()` → `double precision`
- `st_linelocatepoint()` → `double precision`
- `st_linemerge()` → `USER-DEFINED`
- `st_linemerge()` → `USER-DEFINED`
- `st_linestringfromwkb()` → `USER-DEFINED`
- `st_linestringfromwkb()` → `USER-DEFINED`
- `st_linesubstring()` → `USER-DEFINED`
- `st_linesubstring()` → `USER-DEFINED`
- `st_linesubstring()` → `USER-DEFINED`
- `st_linetocurve()` → `USER-DEFINED`
- `st_locatealong()` → `USER-DEFINED`
- `st_locatebetween()` → `USER-DEFINED`
- `st_locatebetweenelevations()` → `USER-DEFINED`
- `st_longestline()` → `USER-DEFINED`
- `st_longestline()` → `USER-DEFINED`
- `st_m()` → `double precision`
- `st_makebox2d()` → `USER-DEFINED`
- `st_makeenvelope()` → `USER-DEFINED`
- `st_makeline()` → `USER-DEFINED`
- `st_makeline()` → `USER-DEFINED`
- `st_makeline()` → `USER-DEFINED`
- `st_makenurbscurve()` → `USER-DEFINED`
- `st_makepoint()` → `USER-DEFINED`
- `st_makepoint()` → `USER-DEFINED`
- `st_makepoint()` → `USER-DEFINED`
- `st_makepointm()` → `USER-DEFINED`
- `st_makepolygon()` → `USER-DEFINED`
- `st_makepolygon()` → `USER-DEFINED`
- `st_makevalid()` → `USER-DEFINED`
- `st_makevalid()` → `USER-DEFINED`
- `st_maxdistance()` → `double precision`
- `st_maxdistance()` → `double precision`
- `st_maximuminscribedcircle()` → `record`
- `st_memsize()` → `integer`
- `st_memunion()` → `USER-DEFINED`
- `st_minimumboundingcircle()` → `USER-DEFINED`
- `st_minimumboundingradius()` → `record`
- `st_minimumclearance()` → `double precision`
- `st_minimumclearanceline()` → `USER-DEFINED`
- `st_minimumspanningtree()` → `integer`
- `st_mlinefromtext()` → `USER-DEFINED`
- `st_mlinefromtext()` → `USER-DEFINED`
- `st_mlinefromwkb()` → `USER-DEFINED`
- `st_mlinefromwkb()` → `USER-DEFINED`
- `st_mmax()` → `double precision`
- `st_mmin()` → `double precision`
- `st_mpointfromtext()` → `USER-DEFINED`
- `st_mpointfromtext()` → `USER-DEFINED`
- `st_mpointfromwkb()` → `USER-DEFINED`
- `st_mpointfromwkb()` → `USER-DEFINED`
- `st_mpolyfromtext()` → `USER-DEFINED`
- `st_mpolyfromtext()` → `USER-DEFINED`
- `st_mpolyfromwkb()` → `USER-DEFINED`
- `st_mpolyfromwkb()` → `USER-DEFINED`
- `st_msize()` → `double precision`
- `st_multi()` → `USER-DEFINED`
- `st_multilinefromwkb()` → `USER-DEFINED`
- `st_multilinestringfromtext()` → `USER-DEFINED`
- `st_multilinestringfromtext()` → `USER-DEFINED`
- `st_multipointfromtext()` → `USER-DEFINED`
- `st_multipointfromwkb()` → `USER-DEFINED`
- `st_multipointfromwkb()` → `USER-DEFINED`
- `st_multipolyfromwkb()` → `USER-DEFINED`
- `st_multipolyfromwkb()` → `USER-DEFINED`
- `st_multipolygonfromtext()` → `USER-DEFINED`
- `st_multipolygonfromtext()` → `USER-DEFINED`
- `st_ndims()` → `smallint`
- `st_node()` → `USER-DEFINED`
- `st_normalize()` → `USER-DEFINED`
- `st_npoints()` → `integer`
- `st_nrings()` → `integer`
- `st_numcontrolpoints()` → `integer`
- `st_numcurves()` → `integer`
- `st_numgeometries()` → `integer`
- `st_numinteriorring()` → `integer`
- `st_numinteriorrings()` → `integer`
- `st_numpatches()` → `integer`
- `st_numpoints()` → `integer`
- `st_nurbscurveisrational()` → `boolean`
- `st_nurbstolinestring()` → `USER-DEFINED`
- `st_offsetcurve()` → `USER-DEFINED`
- `st_orderingequals()` → `boolean`
- `st_orientedenvelope()` → `USER-DEFINED`
- `st_overlaps()` → `boolean`
- `st_patchn()` → `USER-DEFINED`
- `st_perimeter()` → `double precision`
- `st_perimeter()` → `double precision`
- `st_perimeter2d()` → `double precision`
- `st_point()` → `USER-DEFINED`
- `st_point()` → `USER-DEFINED`
- `st_pointfromgeohash()` → `USER-DEFINED`
- `st_pointfromtext()` → `USER-DEFINED`
- `st_pointfromtext()` → `USER-DEFINED`
- `st_pointfromwkb()` → `USER-DEFINED`
- `st_pointfromwkb()` → `USER-DEFINED`
- `st_pointinsidecircle()` → `boolean`
- `st_pointm()` → `USER-DEFINED`
- `st_pointn()` → `USER-DEFINED`
- `st_pointonsurface()` → `USER-DEFINED`
- `st_points()` → `USER-DEFINED`
- `st_pointz()` → `USER-DEFINED`
- `st_pointzm()` → `USER-DEFINED`
- `st_polyfromtext()` → `USER-DEFINED`
- `st_polyfromtext()` → `USER-DEFINED`
- `st_polyfromwkb()` → `USER-DEFINED`
- `st_polyfromwkb()` → `USER-DEFINED`
- `st_polygon()` → `USER-DEFINED`
- `st_polygonfromtext()` → `USER-DEFINED`
- `st_polygonfromtext()` → `USER-DEFINED`
- `st_polygonfromwkb()` → `USER-DEFINED`
- `st_polygonfromwkb()` → `USER-DEFINED`
- `st_polygonize()` → `USER-DEFINED`
- `st_polygonize()` → `USER-DEFINED`
- `st_project()` → `USER-DEFINED`
- `st_project()` → `USER-DEFINED`
- `st_project()` → `USER-DEFINED`
- `st_project()` → `USER-DEFINED`
- `st_quantizecoordinates()` → `USER-DEFINED`
- `st_reduceprecision()` → `USER-DEFINED`
- `st_relate()` → `text`
- `st_relate()` → `text`
- `st_relate()` → `boolean`
- `st_relatematch()` → `boolean`
- `st_removeirrelevantpointsforview()` → `USER-DEFINED`
- `st_removepoint()` → `USER-DEFINED`
- `st_removerepeatedpoints()` → `USER-DEFINED`
- `st_removesmallparts()` → `USER-DEFINED`
- `st_reverse()` → `USER-DEFINED`
- `st_rotate()` → `USER-DEFINED`
- `st_rotate()` → `USER-DEFINED`
- `st_rotate()` → `USER-DEFINED`
- `st_rotatex()` → `USER-DEFINED`
- `st_rotatey()` → `USER-DEFINED`
- `st_rotatez()` → `USER-DEFINED`
- `st_scale()` → `USER-DEFINED`
- `st_scale()` → `USER-DEFINED`
- `st_scale()` → `USER-DEFINED`
- `st_scale()` → `USER-DEFINED`
- `st_scroll()` → `USER-DEFINED`
- `st_segmentize()` → `USER-DEFINED`
- `st_segmentize()` → `USER-DEFINED`
- `st_seteffectivearea()` → `USER-DEFINED`
- `st_setendm()` → `USER-DEFINED`
- `st_setpoint()` → `USER-DEFINED`
- `st_setsrid()` → `USER-DEFINED`
- `st_setsrid()` → `USER-DEFINED`
- `st_setstartm()` → `USER-DEFINED`
- `st_sharedpaths()` → `USER-DEFINED`
- `st_shiftlongitude()` → `USER-DEFINED`
- `st_shortestline()` → `USER-DEFINED`
- `st_shortestline()` → `USER-DEFINED`
- `st_shortestline()` → `USER-DEFINED`
- `st_simplify()` → `USER-DEFINED`
- `st_simplify()` → `USER-DEFINED`
- `st_simplifypolygonhull()` → `USER-DEFINED`
- `st_simplifypreservetopology()` → `USER-DEFINED`
- `st_simplifyvw()` → `USER-DEFINED`
- `st_snap()` → `USER-DEFINED`
- `st_snaptogrid()` → `USER-DEFINED`
- `st_snaptogrid()` → `USER-DEFINED`
- `st_snaptogrid()` → `USER-DEFINED`
- `st_snaptogrid()` → `USER-DEFINED`
- `st_split()` → `USER-DEFINED`
- `st_square()` → `USER-DEFINED`
- `st_squaregrid()` → `record`
- `st_srid()` → `integer`
- `st_srid()` → `integer`
- `st_startm()` → `double precision`
- `st_startpoint()` → `USER-DEFINED`
- `st_subdivide()` → `USER-DEFINED`
- `st_summary()` → `text`
- `st_summary()` → `text`
- `st_swapordinates()` → `USER-DEFINED`
- `st_symdifference()` → `USER-DEFINED`
- `st_symmetricdifference()` → `USER-DEFINED`
- `st_tileenvelope()` → `USER-DEFINED`
- `st_touches()` → `boolean`
- `st_transform()` → `USER-DEFINED`
- `st_transform()` → `USER-DEFINED`
- `st_transform()` → `USER-DEFINED`
- `st_transform()` → `USER-DEFINED`
- `st_transformpipeline()` → `USER-DEFINED`
- `st_translate()` → `USER-DEFINED`
- `st_translate()` → `USER-DEFINED`
- `st_transscale()` → `USER-DEFINED`
- `st_triangulatepolygon()` → `USER-DEFINED`
- `st_unaryunion()` → `USER-DEFINED`
- `st_union()` → `USER-DEFINED`
- `st_union()` → `USER-DEFINED`
- `st_union()` → `USER-DEFINED`
- `st_union()` → `USER-DEFINED`
- `st_union()` → `USER-DEFINED`
- `st_voronoilines()` → `USER-DEFINED`
- `st_voronoipolygons()` → `USER-DEFINED`
- `st_weights()` → `ARRAY`
- `st_within()` → `boolean`
- `st_wkbtosql()` → `USER-DEFINED`
- `st_wkttosql()` → `USER-DEFINED`
- `st_wrapx()` → `USER-DEFINED`
- `st_x()` → `double precision`
- `st_xmax()` → `double precision`
- `st_xmin()` → `double precision`
- `st_xsize()` → `double precision`
- `st_y()` → `double precision`
- `st_ymax()` → `double precision`
- `st_ymin()` → `double precision`
- `st_ysize()` → `double precision`
- `st_z()` → `double precision`
- `st_zmax()` → `double precision`
- `st_zmflag()` → `smallint`
- `st_zmin()` → `double precision`
- `st_zsize()` → `double precision`
- `strict_word_similarity()` → `real`
- `strict_word_similarity_commutator_op()` → `boolean`
- `strict_word_similarity_dist_commutator_op()` → `real`
- `strict_word_similarity_dist_op()` → `real`
- `strict_word_similarity_op()` → `boolean`
- `strpos()` → `integer`
- `text()` → `text`
- `texticlike()` → `boolean`
- `texticlike()` → `boolean`
- `texticnlike()` → `boolean`
- `texticnlike()` → `boolean`
- `texticregexeq()` → `boolean`
- `texticregexeq()` → `boolean`
- `texticregexne()` → `boolean`
- `texticregexne()` → `boolean`
- `translate()` → `text`
- `traslado_costo()` → `numeric`
- `traslado_estimado_min()` → `numeric`
- `updategeometrysrid()` → `text`
- `updategeometrysrid()` → `text`
- `updategeometrysrid()` → `text`
- `uuid_generate_v1()` → `uuid`
- `uuid_generate_v1mc()` → `uuid`
- `uuid_generate_v3()` → `uuid`
- `uuid_generate_v4()` → `uuid`
- `uuid_generate_v5()` → `uuid`
- `uuid_nil()` → `uuid`
- `uuid_ns_dns()` → `uuid`
- `uuid_ns_oid()` → `uuid`
- `uuid_ns_url()` → `uuid`
- `uuid_ns_x500()` → `uuid`
- `validar_ciclo_lugar_padre()` → `trigger`
- `word_similarity()` → `real`
- `word_similarity_commutator_op()` → `boolean`
- `word_similarity_dist_commutator_op()` → `real`
- `word_similarity_dist_op()` → `real`
- `word_similarity_op()` → `boolean`

