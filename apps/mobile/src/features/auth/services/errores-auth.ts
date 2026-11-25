/**
 * Traducción de errores del API a mensajes de formulario (FRONT-03 tarea 3).
 *
 * Reglas de la spec:
 * - `401` y `409` siempre con mensaje **genérico**: nunca se sugiere si un
 *   correo existe.
 * - `429` → "Demasiados intentos, espera un momento".
 * - Fallo de red → mensaje reintentable (la pantalla muestra "Reintentar").
 * - `403` solo llega tras validar la contraseña, así que puede explicar que la
 *   cuenta está suspendida sin filtrar la existencia del correo.
 */
import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

import type { CampoAuth, ErroresFormulario } from '../types';

export interface ErrorFormulario {
  /** Mensaje del banner general. */
  mensaje: string;
  /** Errores por campo (solo para 400 de validación del servidor). */
  porCampo: ErroresFormulario;
  /** true cuando el fallo es local (red/timeout) y se puede reintentar. */
  reintentable: boolean;
}

const CAMPOS_CONOCIDOS: readonly CampoAuth[] = ['nombre', 'correo', 'password', 'aceptaAviso'];

function esCampoConocido(campo: string): campo is CampoAuth {
  return (CAMPOS_CONOCIDOS as readonly string[]).includes(campo);
}

function mapearDetalles(error: ErrorApi): ErroresFormulario {
  const porCampo: ErroresFormulario = {};
  for (const detalle of error.detalles ?? []) {
    if (esCampoConocido(detalle.campo)) {
      porCampo[detalle.campo] = detalle.mensaje;
    }
  }
  return porCampo;
}

/** Convierte cualquier fallo del servicio de auth en algo que la UI entienda. */
export function describirError(error: unknown): ErrorFormulario {
  if (esErrorDeRed(error)) {
    return {
      mensaje: t('auth.errores.sinConexion'),
      porCampo: {},
      reintentable: true,
    };
  }

  if (!(error instanceof ErrorApi)) {
    return {
      mensaje: t('comun.errorDetalle'),
      porCampo: {},
      reintentable: false,
    };
  }

  const generico: ErrorFormulario = {
    mensaje: t('auth.errores.generico'),
    porCampo: {},
    reintentable: false,
  };

  switch (error.statusCode) {
    case 400: {
      const porCampo = mapearDetalles(error);
      return { ...generico, porCampo };
    }
    case 401:
    case 409:
      // Mismo mensaje para credenciales inválidas, correo inexistente o en uso.
      return generico;
    case 403:
      return {
        mensaje: t('auth.errores.cuentaSuspendida'),
        porCampo: {},
        reintentable: false,
      };
    case 429:
      return {
        mensaje: t('auth.errores.demasiadosIntentos'),
        porCampo: {},
        reintentable: false,
      };
    default:
      return generico;
  }
}
