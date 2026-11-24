/**
 * Error homogéneo del cliente (FRONT-02 tarea 3).
 *
 * Reusa la forma del contrato (`RespuestaError`): `{ statusCode, codigo,
 * mensaje, requestId, detalles? }`. `statusCode === 0` marca errores locales
 * (red / timeout) que el motor de sync trata como transitorios.
 */
import type { DetalleError, RespuestaError } from '@trekko/contracts';

/** Código para errores de red/timeout del cliente (sin respuesta del servidor). */
export const CODIGO_ERROR_RED = 'ERROR_DE_RED';

export class ErrorApi extends Error implements RespuestaError {
  readonly statusCode: number;
  readonly codigo: string;
  readonly mensaje: string;
  readonly requestId: string;
  readonly detalles?: DetalleError[];

  constructor(
    statusCode: number,
    codigo: string,
    mensaje: string,
    requestId: string | null,
    detalles?: DetalleError[],
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.mensaje = mensaje;
    this.requestId = requestId ?? '';
    this.detalles = detalles;
  }
}

/** true si el error es local (red/timeout) y, por tanto, reintentable. */
export function esErrorDeRed(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 0;
}
