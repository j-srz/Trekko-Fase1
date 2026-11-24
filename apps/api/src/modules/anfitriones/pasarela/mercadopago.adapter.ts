import { ServiceUnavailableException } from '@nestjs/common';
import { procesarWebhook } from './firma-webhook';
import type {
  EntradaEnlacePago,
  PasarelaPagoPort,
  ResultadoEnlacePago,
  ResultadoWebhook,
} from './pasarela-pago.port';

/** Único host permitido por A10/SSRF (decisión B0105-09). */
const HOST_MERCADO_PAGO = 'https://api.mercadopago.com';

interface PreferenciaMercadoPago {
  id?: string | number;
  init_point?: string;
  sandbox_init_point?: string;
}

/**
 * Adaptador de Mercado Pago (D-11). Solo crea preferencias de cobro de la
 * suscripción; no procesa pagos entre viajeros y prestadores ni guarda datos
 * de tarjeta. El webhook usa el esquema HMAC genérico aprobado (B0105-09).
 */
export class MercadoPagoAdapter implements PasarelaPagoPort {
  constructor(
    private readonly accessToken: string | undefined,
    private readonly secretoWebhook: string | undefined,
  ) {}

  async crearEnlacePago(
    input: EntradaEnlacePago,
  ): Promise<ResultadoEnlacePago> {
    if (!this.accessToken) {
      throw noConfigurada();
    }

    let respuesta: Response;
    try {
      respuesta = await fetch(`${HOST_MERCADO_PAGO}/checkout/preferences`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [
            {
              title: input.descripcion,
              quantity: 1,
              currency_id: 'MXN',
              unit_price: input.montoMxn,
            },
          ],
          external_reference: input.suscripcionId,
          ...(input.correoNegocio
            ? { payer: { email: input.correoNegocio } }
            : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw noConfigurada();
    }

    if (!respuesta.ok) {
      throw noConfigurada();
    }

    const preferencia = (await respuesta.json()) as PreferenciaMercadoPago;
    const url = preferencia.init_point ?? preferencia.sandbox_init_point;
    if (!url || preferencia.id === undefined) {
      throw noConfigurada();
    }

    return { url, referencia: String(preferencia.id) };
  }

  verificarWebhook(
    headers: Record<string, string>,
    rawBody: Buffer,
  ): ResultadoWebhook {
    return procesarWebhook(headers, rawBody, this.secretoWebhook);
  }
}

function noConfigurada(): ServiceUnavailableException {
  return new ServiceUnavailableException({
    codigo: 'SERVICIO_NO_DISPONIBLE',
    mensaje: 'La pasarela de pagos no está disponible en este momento.',
  });
}
