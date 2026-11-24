/**
 * Migraciones del esquema local (FRONT-02 tarea 4).
 *
 * El esquema versión 1 se crea directamente con `schema`. Este módulo deja la
 * infraestructura lista: cada cambio futuro de esquema debe añadir aquí una
 * migración `{ toVersion, steps }` (sin huecos ni duplicados).
 */
import { schemaMigrations } from '@nozbe/watermelondb/Schema/migrations';

export const migraciones = schemaMigrations({ migrations: [] });
