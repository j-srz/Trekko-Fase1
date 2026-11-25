import type { TipoRuta } from '@trekko/contracts';

/** 01 §6: se emite DESPUÉS del commit de publicación (E-18). */
export const EVENTO_RUTA_PUBLICADA = 'rutas.ruta.publicada';

export class RutaPublicadaEvent {
  constructor(
    readonly rutaId: string,
    readonly autorId: string,
    readonly tipo: TipoRuta,
    readonly municipioId: number,
  ) {}
}
