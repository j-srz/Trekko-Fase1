# Guía DB/API para completar los datos visuales

> Propuesta para trabajo posterior con DeepSeek. No se agregaron columnas,
> endpoints ni datos ficticios en esta tarea. El backend actual usa PostgreSQL
> con migraciones TypeORM; **no usa Prisma**. Toda propuesta requiere aprobación
> y una migración nueva, sin editar migraciones ya aplicadas.

## Alcance y estado actual

Esta guía cubre Inicio y Detalle de Ruta. Sus fuentes revisadas son
`packages/contracts/src/tipos/pois.ts` y `rutas.ts`, la caché WatermelonDB v2,
`GET /rutas` / `GET /rutas/:id` (E-15), los DTOs de rutas y las tablas `poi`,
`ruta`, `ruta_poi`, `municipio` y `usuario`.

La respuesta compartida de rutas se llama `Ruta` en el contrato y el móvil la
adapta a `RutaResumen` + `RutaVista`. No existe hoy un tipo `RutaDetalle`.
La respuesta incluye `autor.nombre`, `costoEstimado`, `duracionMin` y paradas
con nombre, categoría, costo y duración de visita. No incluye portada,
categoría de la ruta, nombre del municipio, alias público, agenda por día/hora,
traslado por parada ni coordenadas de las paradas.

La tabla `poi` ya tiene `fotos text[]`, `calificacion_promedio` y
`num_resenas`; `PoiDetalle` ya lleva `fotos`. `PoiResumen` no incluye fotos,
por lo que las tarjetas de Inicio solo tienen imagen después de cachear el
detalle de un POI. La tabla local `pois` ya tiene `fotos_json` opcional.

## 1. Campos recomendados

Los campos nuevos son propuestas, no cambios ejecutados. Conservar los nombres
en español en PostgreSQL (`snake_case`) y `camelCase` en JSON/TypeScript.

### Ruta, municipio y autor

| Ubicación | Campo sugerido | Tipo / nulabilidad | Motivo y fuente |
|---|---|---|---|
| `ruta` | `imagen_url` | `text NULL` | Portada editorial. Usar una URL aprobada y conservar `SinFoto` si falta o no hay red. |
| `ruta` | `categoria_id` | `smallint NULL REFERENCES categoria(id)` | Categoría visible, por ejemplo Naturaleza. No derivarla de una sola parada. |
| `ruta` | `calificacion_promedio` | `numeric(3,2) NULL` | Agregado real de reseñas; `NULL` significa que aún no tiene reseñas. |
| `ruta` | `num_resenas` | `integer NOT NULL DEFAULT 0` | Conteo que acompaña a la calificación. |
| `usuario` | `alias` | `varchar(30) NULL` | Alias público del autor. Añadir índice único parcial `uq_usuario_alias` para valores no nulos si se aprueba su unicidad. |
| `municipio` | `entidad_federativa_id` | `smallint NULL` durante el backfill | Relación de ubicación para mostrar municipio y estado sin inventar el estado a partir del ID. Propuesta normalizada: nueva tabla `entidad_federativa(id smallserial, clave_inegi char(2) UNIQUE, nombre text)` y FK desde `municipio`. |

`ruta.costo_estimado numeric(10,2)` y `ruta.duracion_min integer` ya existen:
no crear duplicados como `costo_total_estimado` o `tiempo_total`. `autor.nombre`
ya se obtiene mediante `ruta.autor_id → usuario.nombre`; `autorNombre` no requiere
columna nueva. Para el `@alias`, exponer `autor.alias` desde la nueva propiedad
opcional de `usuario`.

La calificación no debe inicializarse con un valor de muestra. Si se aprueban
reseñas de rutas, definir también su fuente transaccional (por ejemplo,
`resena_ruta`: `id uuid`, `ruta_id uuid`, `usuario_id uuid`, `calificacion
smallint CHECK (1..5)`, `texto text NULL`, `created_at timestamptz`, con una
restricción de una reseña por usuario/ruta). Los agregados de `ruta` se
actualizarían desde ese módulo/evento; no se deben fabricar reseñas para los
seeds actuales.

### Paradas, agenda y mapa offline

`ruta_poi` ya persiste `ruta_id`, `poi_id`, `orden` y
`duracion_visita_min`. Para una agenda editorial explícita, proponer:

| Ubicación | Campo sugerido | Tipo / nulabilidad | Nota |
|---|---|---|---|
| `ruta_poi` | `dia` | `smallint NOT NULL DEFAULT 1`, `CHECK (dia > 0)` | Backfill de las paradas existentes al día 1; después cargar días solo desde datos editoriales. |
| `ruta_poi` | `hora_llegada` | `time NULL` | `NULL` mientras no haya un horario aprobado. |
| `ruta_poi` | `traslado_min` | `smallint NULL` | No estimar tiempos durante el renderizado. |
| `ruta_poi` | `traslado_km` | `numeric(6,2) NULL` | Opcional; puede calcularse desde las geometrías de POI si hay una regla aprobada. |

Las coordenadas ya existen en `poi.ubicacion`; el API puede devolver
`ubicacion: { lat, lng }` por parada mediante el `JOIN` existente, sin duplicar
coordenadas en PostgreSQL. Para que el mapa siga disponible offline aunque el
POI no esté cacheado, ampliar `ruta_paradas` local con `ubicacion_lat` y
`ubicacion_lng` (`number`, opcionales).

### Modelos TypeScript y WatermelonDB

| Modelo actual | Cambio recomendado |
|---|---|
| `packages/contracts/src/tipos/rutas.ts` — `Ruta` | Añadir `imagenUrl?: string \| null`, `categoria?: CategoriaRef \| null`, `calificacionPromedio?: number \| null`, `numResenas?: number`, `municipio?: { id: number; nombre: string; entidadFederativa?: string \| null }`. Mantener `municipioId`, `autor`, `costoEstimado` y `duracionMin` por compatibilidad. |
| `packages/contracts/src/tipos/rutas.ts` — `AutorRuta` | Añadir `alias?: string \| null`; `id` y `nombre` ya existen. |
| `packages/contracts/src/tipos/rutas.ts` — `RutaParada` | Añadir `dia?: number`, `horaLlegada?: string \| null`, `trasladoMin?: number \| null`, `trasladoKm?: number \| null` y `ubicacion?: PuntoGeo \| null`. Los campos básicos actuales ya existen. |
| `apps/mobile/src/features/itinerarios/types.ts` — `RutaResumen` | Reflejar los campos de portada, categoría, calificación, conteo, municipio y alias como opcionales/nullables. |
| `apps/mobile/src/features/itinerarios/types.ts` — `ParadaRutaVista` / `RutaVista` | Reflejar agenda, traslado y ubicación. Si se introduce `RutaDetalle`, hacerlo como nombre explícito de `RutaVista` en un cambio coordinado; no asumir que ya existe. |
| `packages/contracts/src/tipos/pois.ts` — `PoiResumen` | Añadir `imagenUrl?: string \| null`, derivada de la primera foto real, para que Inicio pueda mostrar imágenes sin descargar `PoiDetalle`. Los campos de puntuación y reseñas ya existen. |
| `apps/mobile/src/features/catalogo/types.ts` — `PoiVista` | Añadir el mismo campo opcional o mapearlo a `fotos`; la tarjeta debe seguir mostrando `SinFoto` cuando falte. |
| WatermelonDB `rutas` | Añadir `imagen_url`, `categoria_slug`, `categoria_nombre`, `calificacion_promedio` (opcionales) y `num_resenas` (`number`, con respaldo `0`). Guardar alias dentro de `autor_json`; guardar los nombres de municipio/estado en columnas opcionales si se decide evitar una lectura adicional de `municipios`. |
| WatermelonDB `ruta_paradas` | Añadir `dia`, `hora_llegada`, `traslado_min`, `traslado_km`, `ubicacion_lat` y `ubicacion_lng`, todos opcionales excepto `dia` si se aprueba el backfill. Nombre, categoría y costo ya están cacheados. |
| WatermelonDB `municipios` | Añadir `entidad_federativa_nombre` (`string`, opcional) si se elige guardar la etiqueta del estado para uso offline. `nombre` del municipio ya existe. |
| WatermelonDB `pois` | No requiere columna nueva para la portada de POI si se reutiliza `fotos_json`; el pull debe poblarlo con la imagen de resumen aprobada. La tabla ya lo declara opcional. |

El esquema local actual es versión 2. Cualquier columna nueva requiere subir la
versión y migrar v2→v3 preservando filas existentes. Nunca editar el esquema o
la migración anterior como si fuera una instalación nueva.

## 2. Respuestas de API, DTOs y seeds

### Rutas

Extender `RutaDto`, `RutaParadaDto`, `AutorRutaDto`, el tipo compartido `Ruta`
y el mapeo de `RutasService` / `RutaRepository`. Las respuestas que devuelven
una ruta deben conservar la misma forma en:

- `GET /rutas` y `GET /rutas/:id` (E-15), que alimentan la lista y el detalle.
- `POST /rutas`, `PATCH /rutas/:id` y `POST /rutas/:id/publicar` (E-16…E-18),
  que también devuelven `RutaDto`.

El query del repositorio debe seleccionar la portada/categoría, resolver
municipio/entidad y alias, y enriquecer cada parada con día/hora/traslado y la
ubicación de `poi`. Mantener el acceso SQL exclusivamente en
`apps/api/src/modules/rutas/repositories/`; no trasladarlo al servicio o al
controlador. `POST /rutas/:id/copiar` (E-19) conserva su contrato de petición
con fecha y `opId`; no cambiar su idempotencia.

### POIs para Inicio

Extender `PoiResumenDto` y el contrato `PoiResumen` con `imagenUrl?` para las
respuestas de `GET /pois/cercanos` (E-08) y `GET /pois?actualizadoDesde=…`
(E-10); `PoiDetalle` (E-09) ya contiene `fotos`. Derivar la portada de
`poi.fotos[1]` en PostgreSQL (arreglos con índice base 1), sin añadir una
columna de imagen duplicada. El cliente debe seguir pudiendo usar el POI si el
URL no se descarga o la conexión falla.

### Seeds

- Ampliar `apps/api/src/database/seeds/rutas-originals.ts` con la categoría y
  una portada editorial aprobada, además de agenda/traslados solo cuando exista
  información verificada. Extender la actualización idempotente para esos
  campos sin reemplazar rutas editadas por usuarios.
- Reutilizar fotos ya cargadas en `poi.fotos` solo si son adecuadas y están
  aprobadas como portada. No usar la imagen adjunta como activo de producción
  ni generar calificaciones/reseñas ficticias.
- Extender el seed de municipios con entidad federativa usando las claves
  oficiales ya disponibles; comprobar la idempotencia.
- Los seeds de POI ya aportan fotos y calificación/conteo según el modelo
  existente. No elevar el conteo ni la calificación para que una tarjeta se vea
  completa.

## 3. Checklist de implementación para DeepSeek

- [ ] Confirmar con producto los campos, privacidad del alias, fuente/licencia
  de imágenes, categorías y si se implementarán reseñas de rutas.
- [ ] Añadir migración TypeORM nueva para `ruta`, `ruta_poi`, `usuario` y
  `municipio` según el alcance aprobado; incluir `up/down`, checks, índices y
  backfill seguro. No modificar migraciones aplicadas.
- [ ] Actualizar entidades, repositorios, servicios, contratos, DTOs y Swagger
  juntos; mantener respuestas existentes compatibles y no incluir alias
  privado/correo del autor.
- [ ] Actualizar E-15…E-18 y E-08/E-10; probar que los endpoints devuelvan
  valores reales/null y que las paradas mantengan su orden.
- [ ] Extender seeds con datos editoriales reales y mantener idempotencia. Dejar
  sin puntuación las rutas sin reseñas.
- [ ] Migrar WatermelonDB v2→v3, actualizar modelos/repositorios y el pull de
  rutas/POIs. Preservar rutas y paradas ya descargadas; no exigir red para leer
  la caché.
- [ ] Conectar `TODO: Conectar con DeepSeek` de Detalle de Ruta: portada,
  categoría, municipio/estado, alias, agenda/traslados y geometría. Mostrar
  `SinFoto` si no existe una imagen/mapa disponible y ocultar la calificación
  cuando el conteo de reseñas sea cero.
- [ ] Conectar la portada de resumen de POI a Inicio usando el dato del delta
  local; no esperar `GET /pois/:id` para poblar las tarjetas.
- [ ] Verificar `typecheck`, `lint`, tests de DTO/repositorio, E2E E-15/E-19,
  migración v2→v3 y tests móviles online/offline, incluyendo campos nulos,
  rutas antiguas y listas sin imagen.
- [ ] Confirmar que no se filtren alias o datos privados y que el fallback
  visual, la fecha de «Usar esta ruta» y los `testID` existentes sigan intactos.
