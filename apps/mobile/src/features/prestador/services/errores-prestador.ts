/**
 * Traducción de errores del API para el panel del prestador (OLA-2-B5).
 *
 * - `400` conserva el mensaje del servidor y sus `detalles` por campo.
 * - `409 OPERACION_DUPLICADA` de tarifas explica cómo resolver la tarifa base.
 * - `403`/`404` se traducen a mensajes accionables; la falta de perfil se trata
 *   como «sin perfil» en los servicios (no como error de pantalla).
 */
import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

export interface ErrorPrestador {
  mensaje: string;
  porCampo: Record<string, string>;
  reintentable: boolean;
}

/** `GET /prestadores/mio` devuelve 404 sin perfil y 403 si aún no tiene rol. */
export function esSinPerfil(error: unknown): boolean {
  return (
    error instanceof ErrorApi &&
    (error.statusCode === 404 || error.statusCode === 403)
  );
}

export function esNoEncontrado(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 404;
}

export function esConflicto(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 409;
}

export function esTarifaBaseDuplicada(error: unknown): boolean {
  return (
    error instanceof ErrorApi &&
    error.statusCode === 409 &&
    error.codigo === 'OPERACION_DUPLICADA'
  );
}

function mapearDetalles(error: ErrorApi): Record<string, string> {
  const porCampo: Record<string, string> = {};
  for (const detalle of error.detalles ?? []) {
    porCampo[detalle.campo] = detalle.mensaje;
  }
  return porCampo;
}

export function describirError(error: unknown): ErrorPrestador {
  if (esErrorDeRed(error)) {
    return {
      mensaje: t('prestador.errores.sinConexion'),
      porCampo: {},
      reintentable: true,
    };
  }

  if (!(error instanceof ErrorApi)) {
    return {
      mensaje: t('prestador.errores.generico'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (esTarifaBaseDuplicada(error)) {
    return {
      mensaje: t('prestador.tarifas.errorBase'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 400) {
    return {
      mensaje: error.mensaje || t('prestador.errores.datosInvalidos'),
      porCampo: mapearDetalles(error),
      reintentable: false,
    };
  }

  if (error.statusCode === 403) {
    return {
      mensaje: t('prestador.errores.sinPermiso'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 404) {
    return {
      mensaje: t('prestador.errores.noEncontrado'),
      porCampo: {},
      reintentable: false,
    };
  }

  return {
    mensaje: error.mensaje || t('prestador.errores.generico'),
    porCampo: mapearDetalles(error),
    reintentable: false,
  };
}
