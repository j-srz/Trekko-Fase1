import { createHmac, timingSafeEqual } from 'node:crypto';
import type {
  EstadoPagoPasarela,
  ResultadoWebhook,
} from './pasarela-pago.port';

/** Cabecera del contrato propio de firma (decisión B0105-09). */
export const CABECERA_FIRMA_PASARELA = 'x-pasarela-firma';

/** Formato canónico: `sha256=<hex>`. */
export function firmarCuerpo(rawBody: Buffer, secreto: string): string {
  return `sha256=${createHmac('sha256', secreto).update(rawBody).digest('hex')}`;
}

/**
 * Verifica HMAC-SHA256 sobre el cuerpo crudo con comparación en tiempo
 * constante. Sin secreto configurado se rechaza siempre (P8).
 */
export function verificarFirmaHmac(
  headers: Record<string, string>,
  rawBody: Buffer,
  secreto: string | undefined,
): boolean {
  if (!secreto) {
    return false;
  }

  const valor =
    headers[CABECERA_FIRMA_PASARELA] ??
    headers['X-Pasarela-Firma'] ??
    headers['x-pasarela-firma'];
  if (typeof valor !== 'string' || valor.length === 0) {
    return false;
  }

  const recibida = valor.startsWith('sha256=') ? valor.slice(7) : valor;
  if (!/^[0-9a-f]{64}$/i.test(recibida)) {
    return false;
  }

  const esperada = createHmac('sha256', secreto).update(rawBody).digest('hex');
  return timingSafeEqual(
    Buffer.from(recibida, 'hex'),
    Buffer.from(esperada, 'hex'),
  );
}

const ESTADOS: ReadonlySet<string> = new Set([
  'aprobado',
  'rechazado',
  'pendiente',
]);

/**
 * Lee el cuerpo `{ referenciaPasarela, estadoPago }` (decisión B0105-09).
 * Nunca se confía en él sin verificar la firma primero.
 */
export function leerEventoPago(rawBody: Buffer): {
  referencia: string;
  estadoPago: EstadoPagoPasarela;
} | null {
  let parseado: unknown;
  try {
    parseado = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return null;
  }

  if (typeof parseado !== 'object' || parseado === null) {
    return null;
  }

  const cuerpo = parseado as Record<string, unknown>;
  const referencia = cuerpo.referenciaPasarela;
  const estadoPago = cuerpo.estadoPago;

  if (
    typeof referencia !== 'string' ||
    referencia.length === 0 ||
    typeof estadoPago !== 'string' ||
    !ESTADOS.has(estadoPago)
  ) {
    return null;
  }

  return {
    referencia,
    estadoPago: estadoPago as EstadoPagoPasarela,
  };
}

/** Firma + lectura del cuerpo en una sola operación. */
export function procesarWebhook(
  headers: Record<string, string>,
  rawBody: Buffer,
  secreto: string | undefined,
): ResultadoWebhook {
  if (!verificarFirmaHmac(headers, rawBody, secreto)) {
    return { valido: false };
  }

  const evento = leerEventoPago(rawBody);
  if (!evento) {
    return { valido: false };
  }

  return {
    valido: true,
    referencia: evento.referencia,
    estadoPago: evento.estadoPago,
  };
}
