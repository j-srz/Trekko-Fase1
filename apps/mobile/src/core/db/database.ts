/**
 * Instancia única de WatermelonDB (FRONT-02 tarea 4).
 *
 * `jsi: false` usa el puente async estable. El JSI síncrono de WatermelonDB
 * 0.28.0 no está verificado en RN 0.88 (riesgo F0101-01 / decisión F0202-01),
 * por lo que se desactiva a propósito.
 */
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { migraciones } from './migraciones';
import { esquema } from './schema';
import { modelos } from './modelos';

const adapter = new SQLiteAdapter({
  dbName: 'trekko',
  schema: esquema,
  migrations: migraciones,
  jsi: false,
  onSetUpError: (error) => {
    // Un error de inicialización (p. ej. BD corrupta) es casi siempre persistente.
    // FRONT-03 mostrará la acción de "recargar" / "cerrar sesión" al usuario.
    throw error;
  },
});

export const database = new Database({
  adapter,
  modelClasses: modelos,
});
