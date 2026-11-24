/**
 * Evento interno `anfitriones.suscripcion.activada` (01 §6).
 * Payload mínimo acordado con `catalogo`: `{ negocioId }` (B0103-04).
 * `suscripcionId` viaja como campo extra tolerado.
 */
export const EVENTO_SUSCRIPCION_ACTIVADA =
  'anfitriones.suscripcion.activada';

export class SuscripcionActivadaEvent {
  constructor(
    public readonly negocioId: string,
    public readonly suscripcionId: string,
  ) {}
}
