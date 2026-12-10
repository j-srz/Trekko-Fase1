/**
 * Esquema local de WatermelonDB (FRONT-02 tarea 4).
 *
 * La UI lee primero de local (01 §2.2.5). Estas 9 tablas son la caché
 * offline-first. `rutas`, `ruta_paradas`, `itinerarios` e `itinerario_paradas`
 * quedan declaradas ahora (vacías) para FRONT-04/06; el sync de FRONT-02 solo
 * puebla `municipios`, `categorias`, `pois`, `cola_sync` y `meta_sync`.
 */
import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const NOMBRES_TABLAS = {
  municipios: 'municipios',
  categorias: 'categorias',
  pois: 'pois',
  rutas: 'rutas',
  rutaParadas: 'ruta_paradas',
  itinerarios: 'itinerarios',
  itinerarioParadas: 'itinerario_paradas',
  colaSync: 'cola_sync',
  metaSync: 'meta_sync',
} as const;

export const VERSION_ESQUEMA = 3;

export const esquema = appSchema({
  version: VERSION_ESQUEMA,
  tables: [
    tableSchema({
      name: NOMBRES_TABLAS.municipios,
      columns: [
        { name: 'clave', type: 'string' },
        { name: 'nombre', type: 'string', isIndexed: true },
        { name: 'es_pueblo_magico', type: 'boolean' },
        { name: 'centroide_lat', type: 'number' },
        { name: 'centroide_lng', type: 'number' },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.categorias,
      columns: [
        { name: 'slug', type: 'string', isIndexed: true },
        { name: 'nombre', type: 'string' },
        { name: 'tipo_gasto', type: 'string' },
        { name: 'icono', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.pois,
      columns: [
        { name: 'nombre', type: 'string', isIndexed: true },
        { name: 'categoria_id', type: 'number' },
        { name: 'categoria_slug', type: 'string' },
        { name: 'categoria_nombre', type: 'string' },
        { name: 'municipio_id', type: 'number', isIndexed: true },
        // OLA-1 (esquema v3): honestidad del dato y destino turístico.
        { name: 'es_ejemplo', type: 'boolean', isOptional: true },
        { name: 'destino_id', type: 'number', isOptional: true },
        { name: 'ubicacion_lat', type: 'number' },
        { name: 'ubicacion_lng', type: 'number' },
        { name: 'costo_promedio', type: 'number' },
        { name: 'destacado', type: 'boolean' },
        { name: 'puntuacion_visible', type: 'number', isOptional: true },
        { name: 'num_resenas', type: 'number' },
        { name: 'enlaces_json', type: 'string' },
        { name: 'activo', type: 'boolean' },
        { name: 'actualizado_en', type: 'number', isIndexed: true },
        { name: 'descripcion', type: 'string', isOptional: true },
        { name: 'direccion', type: 'string', isOptional: true },
        { name: 'horario_json', type: 'string', isOptional: true },
        { name: 'contacto_json', type: 'string', isOptional: true },
        { name: 'contacto_origen', type: 'string', isOptional: true },
        { name: 'fotos_json', type: 'string', isOptional: true },
        { name: 'duracion_visita_min', type: 'number', isOptional: true },
        { name: 'punto_seguro', type: 'boolean', isOptional: true },
        { name: 'negocio_json', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.rutas,
      columns: [
        { name: 'tipo', type: 'string' },
        { name: 'estado', type: 'string' },
        { name: 'titulo', type: 'string', isIndexed: true },
        { name: 'descripcion', type: 'string', isOptional: true },
        { name: 'municipio_id', type: 'number' },
        { name: 'costo_estimado', type: 'number', isOptional: true },
        { name: 'duracion_min', type: 'number', isOptional: true },
        { name: 'usos', type: 'number', isOptional: true },
        { name: 'autor_json', type: 'string', isOptional: true },
        { name: 'publicada_en', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.rutaParadas,
      columns: [
        { name: 'ruta_id', type: 'string', isIndexed: true },
        { name: 'poi_id', type: 'string' },
        { name: 'orden', type: 'number' },
        { name: 'duracion_visita_min', type: 'number' },
        // FRONT-06: copia de la parada de E-15 para que el detalle de la ruta
        // funcione sin conexión aunque el POI no esté en la caché.
        { name: 'nombre', type: 'string', isOptional: true },
        { name: 'categoria_slug', type: 'string', isOptional: true },
        { name: 'costo_promedio', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.itinerarios,
      columns: [
        { name: 'titulo', type: 'string', isOptional: true },
        { name: 'propuesta_json', type: 'string' },
        { name: 'creado_en', type: 'number' },
        // FRONT-06 (decisión F0606-01): idempotencia del guardado offline y
        // mapeo con el id del servidor para poder eliminar tras sincronizar.
        { name: 'op_id', type: 'string', isOptional: true },
        { name: 'servidor_id', type: 'string', isOptional: true },
        { name: 'estado_sync', type: 'string', isOptional: true },
        { name: 'motivo_rechazo', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.itinerarioParadas,
      columns: [
        { name: 'itinerario_id', type: 'string', isIndexed: true },
        { name: 'poi_id', type: 'string' },
        { name: 'orden', type: 'number' },
        { name: 'dia', type: 'number' },
        { name: 'fecha', type: 'string', isOptional: true },
        { name: 'hora_llegada', type: 'string', isOptional: true },
        { name: 'duracion_visita_min', type: 'number' },
        { name: 'costo_mxn', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.colaSync,
      columns: [
        { name: 'tipo', type: 'string' },
        { name: 'datos_json', type: 'string' },
        { name: 'ocurrido_en', type: 'number' },
        { name: 'estado', type: 'string', isIndexed: true },
        { name: 'intentos', type: 'number' },
        { name: 'ultimo_error', type: 'string', isOptional: true },
        { name: 'creado_en', type: 'number' },
      ],
    }),
    tableSchema({
      name: NOMBRES_TABLAS.metaSync,
      columns: [{ name: 'valor', type: 'string' }],
    }),
  ],
});
