/**
 * Clasificación de errores de itinerarios (FRONT-06). Vive en `services`
 * porque los hooks no pueden importar `core/api` (frontera 01 §2.2.5).
 */
import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

export { esErrorDeRed };

/** La fecha o los parámetros no son válidos (400 del contrato). */
export function esErrorDatosInvalidos(error: unknown): boolean {
  return (
    error instanceof ErrorApi &&
    error.statusCode === 400 &&
    error.codigo === 'DATOS_INVALIDOS'
  );
}

/** Mensaje visible para un fallo del servicio de itinerarios. */
export function mensajeErrorItinerarios(error: unknown): string {
  if (esErrorDeRed(error)) {
    return t('comun.sinConexionDetalle');
  }
  if (esErrorDatosInvalidos(error)) {
    return t('comun.errorDetalle');
  }
  return t('comun.errorDetalle');
}
