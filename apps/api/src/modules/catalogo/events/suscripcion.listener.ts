import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PoiRepository } from '../repositories/poi.repository';

/** Nombres definidos en 01 §6; los emite el módulo `anfitriones` (BACK-05). */
export const EVENTO_SUSCRIPCION_ACTIVADA =
  'anfitriones.suscripcion.activada';
export const EVENTO_SUSCRIPCION_VENCIDA = 'anfitriones.suscripcion.vencida';

/**
 * Contrato mínimo del evento de suscripción acordado con BACK-05
 * (decisión B0103-04). Se toleran campos extra como `ocurridoEn`.
 */
export interface SuscripcionEvento {
  negocioId: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Única vía por la que cambia `poi.destacado` (BACK-03 t9):
 * una suscripción activa destaca los POIs del negocio; su vencimiento los
 * vuelve a dejar sin destacar. El módulo no lee `suscripcion`.
 */
@Injectable()
export class SuscripcionListener {
  constructor(private readonly pois: PoiRepository) {}

  @OnEvent(EVENTO_SUSCRIPCION_ACTIVADA)
  async alActivar(evento: SuscripcionEvento): Promise<void> {
    await this.aplicar(evento, true);
  }

  @OnEvent(EVENTO_SUSCRIPCION_VENCIDA)
  async alVencer(evento: SuscripcionEvento): Promise<void> {
    await this.aplicar(evento, false);
  }

  private async aplicar(
    evento: SuscripcionEvento | null | undefined,
    destacado: boolean,
  ): Promise<void> {
    // Un payload malformado no debe tumbar el proceso ni escribir nada.
    if (!evento || typeof evento.negocioId !== 'string') {
      return;
    }
    if (!UUID.test(evento.negocioId)) {
      return;
    }

    await this.pois.actualizarDestacadoPorNegocio(evento.negocioId, destacado);
  }
}
