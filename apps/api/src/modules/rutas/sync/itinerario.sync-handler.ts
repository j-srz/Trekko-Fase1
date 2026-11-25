import { Injectable } from '@nestjs/common';
import type { ItinerarioPropuesta } from '@trekko/contracts';
import { ItinerariosService } from '../services/itinerarios.service';

export interface DatosItinerarioGuardarSync {
  titulo?: string;
  propuesta: ItinerarioPropuesta;
}

export interface DatosItinerarioEliminarSync {
  itinerarioId: string;
}

/**
 * Handlers de `POST /sync` para itinerarios (CONTRATO_WS_SYNC_TOTP §1).
 * BACK-06 los registrará con `@SyncHandler('itinerario.guardar'|'…eliminar')`;
 * aquí no se registran para no adelantar infraestructura de ese paso.
 */
@Injectable()
export class ItinerarioSyncHandler {
  constructor(private readonly itinerarios: ItinerariosService) {}

  async guardar(
    usuarioId: string,
    opId: string,
    datos: DatosItinerarioGuardarSync,
  ): Promise<{ itinerarioId: string }> {
    const { itinerario } = await this.itinerarios.guardar(usuarioId, {
      opId,
      titulo: datos.titulo,
      propuesta: datos.propuesta,
    });
    return { itinerarioId: itinerario.id };
  }

  async eliminar(
    usuarioId: string,
    datos: DatosItinerarioEliminarSync,
  ): Promise<Record<string, never>> {
    await this.itinerarios.eliminar(usuarioId, datos.itinerarioId);
    return {};
  }
}
