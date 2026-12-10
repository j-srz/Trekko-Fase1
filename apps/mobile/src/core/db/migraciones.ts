/**
 * Migraciones del esquema local (FRONT-02 tarea 4).
 *
 * El esquema versión 1 se crea directamente con `schema`; cada cambio futuro
 * añade aquí una migración `{ toVersion, steps }` (sin huecos ni duplicados).
 */
import {
  addColumns,
  createTable,
  schemaMigrations,
} from '@nozbe/watermelondb/Schema/migrations';

export const migraciones = schemaMigrations({
  migrations: [
    {
      // FRONT-06: estado de sincronización y mapeo con el servidor.
      toVersion: 2,
      steps: [
        addColumns({
          table: 'itinerarios',
          columns: [
            { name: 'op_id', type: 'string', isOptional: true },
            { name: 'servidor_id', type: 'string', isOptional: true },
            { name: 'estado_sync', type: 'string', isOptional: true },
            { name: 'motivo_rechazo', type: 'string', isOptional: true },
          ],
        }),
        addColumns({
          table: 'ruta_paradas',
          columns: [
            { name: 'nombre', type: 'string', isOptional: true },
            { name: 'categoria_slug', type: 'string', isOptional: true },
            { name: 'costo_promedio', type: 'number', isOptional: true },
          ],
        }),
      ],
    },
    {
      // OLA-1: honestidad del dato, destino y origen del contacto.
      toVersion: 3,
      steps: [
        addColumns({
          table: 'pois',
          columns: [
            { name: 'es_ejemplo', type: 'boolean', isOptional: true },
            { name: 'destino_id', type: 'number', isOptional: true },
            { name: 'contacto_origen', type: 'string', isOptional: true },
          ],
        }),
      ],
    },
    {
      // OLA-4-B2: esquema v4 del modelo final. Aditivo: conserva POIs,
      // rutas e itinerarios y añade fichas, subtipos, tarifas y colas de
      // contenido pendiente de sincronizar.
      toVersion: 4,
      steps: [
        addColumns({
          table: 'pois',
          columns: [{ name: 'tipo', type: 'string', isOptional: true }],
        }),
        addColumns({
          table: 'itinerarios',
          columns: [
            { name: 'modo_transporte', type: 'string', isOptional: true },
            { name: 'distancia_total_m', type: 'number', isOptional: true },
          ],
        }),
        createTable({
          name: 'fichas',
          columns: [
            { name: 'tipo', type: 'string', isIndexed: true },
            { name: 'nombre', type: 'string', isIndexed: true },
            { name: 'subtitulo', type: 'string', isOptional: true },
            { name: 'categoria_id', type: 'number', isOptional: true },
            { name: 'categoria_slug', type: 'string', isOptional: true },
            { name: 'categoria_nombre', type: 'string', isOptional: true },
            { name: 'destino_id', type: 'number', isOptional: true },
            { name: 'municipio_id', type: 'number', isOptional: true },
            { name: 'ubicacion_lat', type: 'number', isOptional: true },
            { name: 'ubicacion_lng', type: 'number', isOptional: true },
            { name: 'estado', type: 'string', isOptional: true },
            { name: 'es_ejemplo', type: 'boolean' },
            { name: 'precio_min', type: 'number', isOptional: true },
            { name: 'precio_max', type: 'number', isOptional: true },
            { name: 'unidad_precio', type: 'string', isOptional: true },
            { name: 'duracion_min', type: 'number', isOptional: true },
            { name: 'duracion_max', type: 'number', isOptional: true },
            { name: 'telefono', type: 'string', isOptional: true },
            { name: 'whatsapp', type: 'string', isOptional: true },
            { name: 'sitio_web', type: 'string', isOptional: true },
            { name: 'instagram', type: 'string', isOptional: true },
            { name: 'calificacion', type: 'number', isOptional: true },
            { name: 'num_resenas', type: 'number' },
            { name: 'detalle_json', type: 'string', isOptional: true },
            { name: 'actualizado_en', type: 'number', isIndexed: true },
            { name: 'eliminado_en', type: 'number', isOptional: true },
          ],
        }),
        createTable({
          name: 'lugares',
          columns: [
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'negocio_id', type: 'string', isOptional: true },
            { name: 'municipio_id', type: 'number', isOptional: true },
            { name: 'ubicacion_lat', type: 'number', isOptional: true },
            { name: 'ubicacion_lng', type: 'number', isOptional: true },
            { name: 'direccion', type: 'string', isOptional: true },
            { name: 'costo_promedio', type: 'number', isOptional: true },
            { name: 'horario_json', type: 'string', isOptional: true },
            { name: 'fotos_json', type: 'string', isOptional: true },
            { name: 'punto_seguro', type: 'boolean', isOptional: true },
            { name: 'es_ejemplo', type: 'boolean' },
            { name: 'actualizado_en', type: 'number', isIndexed: true },
          ],
        }),
        createTable({
          name: 'servicios',
          columns: [
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'prestador_id', type: 'string', isOptional: true },
            { name: 'lugar_id', type: 'string', isOptional: true },
            { name: 'clase', type: 'string' },
            { name: 'modalidad', type: 'string' },
            { name: 'precio', type: 'number', isOptional: true },
            { name: 'unidad_precio', type: 'string', isOptional: true },
            { name: 'duracion_min', type: 'number', isOptional: true },
            { name: 'punto_encuentro_lat', type: 'number', isOptional: true },
            { name: 'punto_encuentro_lng', type: 'number', isOptional: true },
            { name: 'area_json', type: 'string', isOptional: true },
            { name: 'estado', type: 'string' },
            { name: 'es_ejemplo', type: 'boolean' },
            { name: 'actualizado_en', type: 'number', isIndexed: true },
          ],
        }),
        createTable({
          name: 'actividades',
          columns: [
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'lugar_id', type: 'string', isOptional: true },
            { name: 'servicio_id', type: 'string', isOptional: true },
            { name: 'modo', type: 'string' },
            { name: 'dificultad', type: 'string', isOptional: true },
            { name: 'duracion_min', type: 'number', isOptional: true },
            { name: 'costo', type: 'number', isOptional: true },
            { name: 'sendero_json', type: 'string', isOptional: true },
            { name: 'estado', type: 'string' },
            { name: 'es_ejemplo', type: 'boolean' },
            { name: 'actualizado_en', type: 'number', isIndexed: true },
          ],
        }),
        createTable({
          name: 'tarifas',
          columns: [
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'nombre', type: 'string' },
            { name: 'tipo_persona', type: 'string' },
            { name: 'precio', type: 'number' },
            { name: 'moneda', type: 'string' },
            { name: 'unidad', type: 'string' },
            { name: 'condiciones', type: 'string', isOptional: true },
            { name: 'vigencia_inicio', type: 'string', isOptional: true },
            { name: 'vigencia_fin', type: 'string', isOptional: true },
            { name: 'es_base', type: 'boolean' },
            { name: 'actualizado_en', type: 'number' },
          ],
        }),
        createTable({
          name: 'prestadores',
          columns: [
            { name: 'usuario_id', type: 'string', isOptional: true },
            { name: 'tipo', type: 'string' },
            { name: 'nombre', type: 'string', isIndexed: true },
            { name: 'descripcion', type: 'string', isOptional: true },
            { name: 'telefono', type: 'string', isOptional: true },
            { name: 'whatsapp', type: 'string', isOptional: true },
            { name: 'correo_contacto', type: 'string', isOptional: true },
            { name: 'sitio_web', type: 'string', isOptional: true },
            { name: 'instagram', type: 'string', isOptional: true },
            { name: 'idiomas_json', type: 'string', isOptional: true },
            { name: 'verificado', type: 'boolean' },
            { name: 'estado', type: 'string' },
            { name: 'actualizado_en', type: 'number', isIndexed: true },
          ],
        }),
        createTable({
          name: 'media',
          columns: [
            { name: 'ficha_id', type: 'string', isOptional: true, isIndexed: true },
            { name: 'poi_id', type: 'string', isOptional: true },
            { name: 'url', type: 'string' },
            { name: 'miniatura_url', type: 'string', isOptional: true },
            { name: 'alt', type: 'string', isOptional: true },
            { name: 'credito', type: 'string', isOptional: true },
            { name: 'orden', type: 'number' },
            { name: 'es_portada', type: 'boolean' },
          ],
        }),
        createTable({
          name: 'horarios',
          columns: [
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'dia_semana', type: 'number' },
            { name: 'orden', type: 'number' },
            { name: 'cerrado', type: 'boolean' },
            { name: 'abierto_24h', type: 'boolean' },
            { name: 'abre', type: 'string', isOptional: true },
            { name: 'cierra', type: 'string', isOptional: true },
          ],
        }),
        createTable({
          name: 'aportes',
          columns: [
            { name: 'op_id', type: 'string', isOptional: true, isIndexed: true },
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'usuario_id', type: 'string', isOptional: true },
            { name: 'tipo', type: 'string' },
            { name: 'texto', type: 'string', isOptional: true },
            { name: 'duracion_min', type: 'number', isOptional: true },
            { name: 'fotos_json', type: 'string', isOptional: true },
            { name: 'estado', type: 'string' },
            { name: 'estado_sync', type: 'string', isIndexed: true },
            { name: 'creado_en', type: 'number' },
          ],
        }),
        createTable({
          name: 'resenas',
          columns: [
            { name: 'op_id', type: 'string', isOptional: true, isIndexed: true },
            { name: 'ficha_id', type: 'string', isIndexed: true },
            { name: 'usuario_id', type: 'string', isOptional: true },
            { name: 'check_in_id', type: 'string', isOptional: true },
            { name: 'calificacion', type: 'number' },
            { name: 'texto', type: 'string', isOptional: true },
            { name: 'origen', type: 'string' },
            { name: 'oculta', type: 'boolean' },
            { name: 'estado_sync', type: 'string', isIndexed: true },
            { name: 'creado_en', type: 'number' },
          ],
        }),
      ],
    },
  ],
});
