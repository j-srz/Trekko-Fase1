/**
 * Evento interno `anfitriones.suscripcion.vencida` (01 §6). Se emite al
 * vencer y también al cancelar (B0103-04), para que `catalogo` retire
 * `destacado`. Payload mínimo: `{ negocioId }`.
 */
export const EVENTO_SUSCRIPCION_VENCIDA = 'anfitriones.suscripcion.vencida';

export class SuscripcionVencidaEvent {
  constructor(
    public readonly negocioId: string,
    public readonly suscripcionId: string,
  ) {}
}
