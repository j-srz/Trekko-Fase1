/**
 * Migraciones del esquema local (FRONT-02 tarea 4).
 *
 * El esquema versión 1 se crea directamente con `schema`; cada cambio futuro
 * añade aquí una migración `{ toVersion, steps }` (sin huecos ni duplicados).
 */
import {
  addColumns,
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
  ],
});
