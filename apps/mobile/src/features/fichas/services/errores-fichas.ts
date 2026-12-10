/**
 * Errores del API traducidos para la UI de fichas (OLA-2-B5, móvil B).
 *
 * - `400` conserva el mensaje del servidor y sus `detalles` por campo.
 * - `401`/`403` se traducen a mensajes accionables (sesión vs. permiso).
 * - Los errores locales (`statusCode === 0`) son reintentables.
 */
import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

export interface ErrorFicha {
  mensaje: string;
  porCampo: Record<string, string>;
  reintentable: boolean;
}

export { esErrorDeRed };

export function esNoEncontrado(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 404;
}

export function esSinSesion(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 401;
}

export function esConflicto(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 409;
}

function mapearDetalles(error: ErrorApi): Record<string, string> {
  const porCampo: Record<string, string> = {};
  for (const detalle of error.detalles ?? []) {
    porCampo[detalle.campo] = detalle.mensaje;
  }
  return porCampo;
}

export function describirErrorFicha(error: unknown): ErrorFicha {
  if (esErrorDeRed(error)) {
    return {
      mensaje: t('ficha.errores.sinConexion'),
      porCampo: {},
      reintentable: true,
    };
  }

  if (!(error instanceof ErrorApi)) {
    return {
      mensaje: t('ficha.errores.generico'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 400) {
    return {
      mensaje: error.mensaje || t('ficha.errores.datosInvalidos'),
      porCampo: mapearDetalles(error),
      reintentable: false,
    };
  }

  if (error.statusCode === 401) {
    return {
      mensaje: t('ficha.errores.sinSesion'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 403) {
    return {
      mensaje: t('ficha.errores.sinPermiso'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 404) {
    return {
      mensaje: t('ficha.errores.noEncontrado'),
      porCampo: {},
      reintentable: false,
    };
  }

  if (error.statusCode === 409) {
    return {
      mensaje: t('ficha.errores.duplicada'),
      porCampo: {},
      reintentable: false,
    };
  }

  return {
    mensaje: error.mensaje || t('ficha.errores.generico'),
    porCampo: mapearDetalles(error),
    reintentable: false,
  };
}
