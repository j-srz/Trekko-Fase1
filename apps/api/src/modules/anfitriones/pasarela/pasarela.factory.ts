import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../../config/configuration';
import { MercadoPagoAdapter } from './mercadopago.adapter';
import type { PasarelaPagoPort } from './pasarela-pago.port';
import { StubAdapter } from './stub.adapter';

const logger = new Logger('PasarelaPago');

/**
 * Elige el adaptador por `PASARELA` (decisión B0105-09):
 * - `stub` (o `mercadopago` sin token en dev/test): enlace local y HMAC.
 * - `mercadopago` con token: preferencia real contra el host fijo.
 * - Cualquier otro valor: el arranque falla.
 *
 * Si no hay `PASARELA_WEBHOOK_SECRET`, el adaptador rechaza todo webhook.
 */
export function crearPasarela(
  config: ConfigService<AppConfig, true>,
): PasarelaPagoPort {
  const pasarela = config.get('pasarela', { infer: true });
  const proveedor = (pasarela?.proveedor ?? 'mercadopago').toLowerCase();
  const token = pasarela?.accessToken;
  const secreto = pasarela?.webhookSecret;

  if (!secreto) {
    logger.warn(
      'PASARELA_WEBHOOK_SECRET no está configurado: se rechazará todo webhook (401).',
    );
  }

  if (proveedor === 'stub') {
    logger.warn('Pasarela en modo stub (solo desarrollo/pruebas).');
    return new StubAdapter(secreto);
  }

  if (proveedor === 'mercadopago') {
    if (!token) {
      logger.warn(
        'Mercado Pago sin PASARELA_ACCESS_TOKEN: se usa el stub (desarrollo/pruebas).',
      );
      return new StubAdapter(secreto);
    }
    return new MercadoPagoAdapter(token, secreto);
  }

  throw new Error(
    `PASARELA desconocida: ${proveedor}. Valores admitidos: mercadopago, stub.`,
  );
}
