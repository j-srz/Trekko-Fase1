/**
 * API pública de la capa de datos local. Los repositorios son la ÚNICA puerta
 * de entrada a WatermelonDB (01 §2.2.5): pantallas y componentes nunca
 * importan `@nozbe/watermelondb` directamente.
 */
export { database } from './database';
export { esquema, NOMBRES_TABLAS, VERSION_ESQUEMA } from './schema';
export { migraciones } from './migraciones';
export * from './modelos';
