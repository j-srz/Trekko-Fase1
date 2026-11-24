import { randomUUID } from 'node:crypto';
import { procesarWebhook } from './firma-webhook';
import type {
  EntradaEnlacePago,
  PasarelaPagoPort,
  ResultadoEnlacePago,
  ResultadoWebhook,
} from './pasarela-pago.port';

/**
 * Pasarela de desarrollo/pruebas: genera una URL local fija y valida el
 * webhook con el mismo HMAC del contrato. No llama a ningún host externo.
 */
export class StubAdapter implements PasarelaPagoPort {
  constructor(private readonly secretoWebhook: string | undefined) {}

  async crearEnlacePago(
    input: EntradaEnlacePago,
  ): Promise<ResultadoEnlacePago> {
    if (!Number.isFinite(input.montoMxn) || input.montoMxn <= 0) {
      throw new Error('El monto del enlace debe ser mayor que cero.');
    }

    const referencia = `stub_${randomUUID().replaceAll('-', '')}`;
    return {
      url: `https://pagos.trekko.local/checkout/${referencia}`,
      referencia,
    };
  }

  verificarWebhook(
    headers: Record<string, string>,
    rawBody: Buffer,
  ): ResultadoWebhook {
    return procesarWebhook(headers, rawBody, this.secretoWebhook);
  }
}
