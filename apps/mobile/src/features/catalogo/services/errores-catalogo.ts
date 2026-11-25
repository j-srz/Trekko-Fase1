/**
 * Clasificación de errores del catálogo (FRONT-04). Vive en `services` porque
 * los hooks no pueden importar `core/api` (regla de fronteras, 01 §2.2.5).
 */
import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';

export { esErrorDeRed };

/** El POI existe en caché pero ya no está activo en el servidor. */
export function esErrorNoEncontrado(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 404;
}
