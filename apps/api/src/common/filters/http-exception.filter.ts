import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { DetalleError } from '@trekko/contracts';
import type { Request, Response } from 'express';

/**
 * Petición con los augments de pino-http (id y log estructurado).
 * En runtime ambos los coloca el middleware; el tipado los declara
 * obligatorios, por eso se accede de forma defensiva.
 */
type PeticionConLog = Request & {
  id: unknown;
  log: unknown;
};

/** Cuerpo que Nest pone dentro de una HttpException. */
interface CuerpoHttpException {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  codigo?: string;
  mensaje?: string;
  detalles?: DetalleError[];
}

/** Código del contrato cuando la excepción no trae uno explícito. */
const CODIGO_POR_STATUS: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'DATOS_INVALIDOS',
  [HttpStatus.UNAUTHORIZED]: 'NO_AUTENTICADO',
  [HttpStatus.FORBIDDEN]: 'SIN_PERMISO',
  [HttpStatus.NOT_FOUND]: 'NO_ENCONTRADO',
  [HttpStatus.TOO_MANY_REQUESTS]: 'DEMASIADAS_PETICIONES',
};

/** Mensaje genérico por status: nunca expone detalles internos. */
const MENSAJE_POR_STATUS: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Los datos enviados no son válidos.',
  [HttpStatus.UNAUTHORIZED]: 'No autenticado o token inválido.',
  [HttpStatus.FORBIDDEN]: 'No tienes permiso para esta acción.',
  [HttpStatus.NOT_FOUND]: 'Recurso no encontrado.',
  [HttpStatus.CONFLICT]: 'La operación no es válida en el estado actual.',
  [HttpStatus.TOO_MANY_REQUESTS]:
    'Demasiadas peticiones. Inténtalo de nuevo más tarde.',
  [HttpStatus.SERVICE_UNAVAILABLE]:
    'El servicio no está disponible en este momento.',
};

/**
 * Extrae el campo de un mensaje de class-validator:
 * "property X should not exist" → X; "nombre must be a string" → nombre.
 */
function campoDesdeMensaje(mensaje: string): string {
  const patron = /^property (\S+)/.exec(mensaje);
  if (patron) {
    return patron[1];
  }
  return mensaje.split(' ')[0] || 'desconocido';
}

interface ErrorNormalizado {
  statusCode: number;
  codigo: string;
  mensaje: string;
  detalles?: DetalleError[];
}

/**
 * Filtro GLOBAL de errores con el formato homogéneo del contrato:
 * { statusCode, codigo, mensaje, requestId, detalles? }.
 *
 * Garantías (BACK-01 tarea 5 y 01 §4):
 * - nunca expone stack, nombres de tabla ni mensajes del driver de BD;
 * - `detalles` solo aparece en 400 de validación, como [{ campo, mensaje }];
 * - todo error no controlado se registra COMPLETO por Pino (con requestId)
 *   pero se responde con un mensaje genérico.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(excepcion: unknown, host: ArgumentsHost): void {
    const contexto = host.switchToHttp();
    const respuesta = contexto.getResponse<Response>();
    const peticion = contexto.getRequest<PeticionConLog>();

    const requestId = this.obtenerRequestId(peticion);
    const error = this.normalizar(excepcion);

    // Registro interno completo (stack incluido); la respuesta sale limpia.
    const log = peticion.log as
      | { error: (mensaje: string) => void }
      | undefined;
    log?.error(
      `Error ${error.statusCode} (${error.codigo}) [${requestId}]: ${
        excepcion instanceof Error
          ? excepcion.stack ?? excepcion.message
          : String(excepcion)
      }`,
    );

    respuesta.status(error.statusCode).json({
      statusCode: error.statusCode,
      codigo: error.codigo,
      mensaje: error.mensaje,
      requestId,
      ...(error.detalles ? { detalles: error.detalles } : {}),
    });
  }

  /** requestId de pino-http, con respaldo en cabecera y '-'. */
  private obtenerRequestId(peticion: PeticionConLog): string {
    if (typeof peticion.id === 'string' && peticion.id.length > 0) {
      return peticion.id;
    }
    if (typeof peticion.id === 'number') {
      return String(peticion.id);
    }
    const cabecera = peticion.headers['x-request-id'];
    return typeof cabecera === 'string' && cabecera.length > 0
      ? cabecera
      : '-';
  }

  private normalizar(excepcion: unknown): ErrorNormalizado {
    if (excepcion instanceof HttpException) {
      const respuestaExcepcion = excepcion.getResponse();
      const esObjeto =
        typeof respuestaExcepcion === 'object' && respuestaExcepcion !== null;
      const cuerpo: CuerpoHttpException = esObjeto
        ? (respuestaExcepcion as CuerpoHttpException)
        : {};
      const statusCode =
        typeof cuerpo.statusCode === 'number'
          ? cuerpo.statusCode
          : excepcion.getStatus();

      // 1) La excepción trae código propio (p. ej. 409 CORREO_EN_USO o el 503
      //    del health): se respeta tal cual.
      if (typeof cuerpo.codigo === 'string' && cuerpo.codigo.length > 0) {
        return {
          statusCode,
          codigo: cuerpo.codigo,
          mensaje:
            typeof cuerpo.mensaje === 'string' && cuerpo.mensaje.length > 0
              ? cuerpo.mensaje
              : MENSAJE_POR_STATUS[statusCode] ?? 'Error inesperado.',
          ...(Array.isArray(cuerpo.detalles) && cuerpo.detalles.length > 0
            ? { detalles: cuerpo.detalles }
            : {}),
        };
      }

      // 2) 400 de validación: array de mensajes → detalles [{ campo, mensaje }].
      if (statusCode === HttpStatus.BAD_REQUEST) {
        const mensajes = Array.isArray(cuerpo.message)
          ? cuerpo.message
          : typeof cuerpo.message === 'string'
            ? [cuerpo.message]
            : [];

        if (mensajes.length > 0) {
          return {
            statusCode: HttpStatus.BAD_REQUEST,
            codigo: 'DATOS_INVALIDOS',
            mensaje: MENSAJE_POR_STATUS[HttpStatus.BAD_REQUEST],
            detalles: mensajes.map((mensaje) => ({
              campo: campoDesdeMensaje(mensaje),
              mensaje,
            })),
          };
        }

        return {
          statusCode: HttpStatus.BAD_REQUEST,
          codigo: 'DATOS_INVALIDOS',
          mensaje: MENSAJE_POR_STATUS[HttpStatus.BAD_REQUEST],
        };
      }

      // 3) Status conocido (401/403/404/429…) con mensaje genérico en español.
      const codigoConocido = CODIGO_POR_STATUS[statusCode];
      if (codigoConocido) {
        return {
          statusCode,
          codigo: codigoConocido,
          mensaje: MENSAJE_POR_STATUS[statusCode] ?? 'Error inesperado.',
        };
      }

      // 4) Otros status de negocio (409…): el código explícito es requerido
      //    por contrato; sin él respondemos genérico (decisión B0101-09).
      return {
        statusCode,
        codigo: 'ERROR_INTERNO',
        mensaje:
          MENSAJE_POR_STATUS[statusCode] ?? 'Error interno del servidor.',
      };
    }

    // 5) Errores no-HTTP (bug, driver de BD…): 500 genérico.
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Error interno del servidor.',
    };
  }
}
