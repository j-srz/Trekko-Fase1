/** Estados de pago que entiende el webhook (CONTRATO/BACK-05 t6). */
export type EstadoPagoPasarela = 'aprobado' | 'rechazado' | 'pendiente';

export interface EntradaEnlacePago {
  suscripcionId: string;
  /** MXN; la suscripción Premium son 200.00. */
  montoMxn: number;
  descripcion: string;
  correoNegocio?: string;
}

export interface ResultadoEnlacePago {
  url: string;
  referencia: string;
}

export interface ResultadoWebhook {
  valido: boolean;
  referencia?: string;
  estadoPago?: EstadoPagoPasarela;
}

/**
 * Puerto de la pasarela de pagos (D-11). Las implementaciones solo pueden
 * llamar a hosts fijos del proveedor; nunca a URLs recibidas del cliente
 * (A10, SSRF).
 */
export interface PasarelaPagoPort {
  crearEnlacePago(input: EntradaEnlacePago): Promise<ResultadoEnlacePago>;
  verificarWebhook(
    headers: Record<string, string>,
    rawBody: Buffer,
  ): ResultadoWebhook;
}

/** Token de inyección de Nest. */
export const PASARELA_PAGO = Symbol('PASARELA_PAGO');
