/** 01 §6: primera vez que un usuario usa una ruta (E-19). */
export const EVENTO_RUTA_USADA = 'rutas.ruta.usada';

export class RutaUsadaEvent {
  constructor(
    readonly rutaId: string,
    readonly autorId: string,
    readonly usuarioId: string,
    readonly itinerarioId: string,
  ) {}
}
