import { database } from '../database';
import { Itinerario, ItinerarioParada } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

import type { ItinerarioPropuesta } from '@trekko/contracts';

/** Datos de un itinerario guardado localmente. */
export interface ItinerarioLocal {
  id: string;
  titulo: string | null;
  propuesta: ItinerarioPropuesta;
  creadoEn: number;
}

/**
 * Acceso local a itinerarios (FRONT-02 tarea 5). La UI de itinerarios llega
 * en FRONT-06; aquí queda la puerta de entrada y el CRUD básico offline.
 */
export class ItinerarioLocalRepo {
  private get coleccion() {
    return database.get<Itinerario>(NOMBRES_TABLAS.itinerarios);
  }

  async guardar(itinerario: ItinerarioLocal): Promise<void> {
    await database.write(async () => {
      await this.coleccion.create((m) => {
        m._raw.id = itinerario.id;
        m.titulo = itinerario.titulo;
        m.propuestaJson = itinerario.propuesta;
        m.creadoEn = itinerario.creadoEn;
      });
    });
  }

  async eliminar(id: string): Promise<void> {
    const existente = await this.coleccion.find(id).catch(() => null);
    if (existente) {
      await database.write(async () => {
        await existente.destroyPermanently();
      });
    }
  }

  async obtener(id: string): Promise<Itinerario | null> {
    return this.coleccion.find(id).catch(() => null);
  }

  async obtenerTodos(): Promise<Itinerario[]> {
    return this.coleccion.query().fetch();
  }

  /**
   * Borra los itinerarios guardados y sus paradas (datos del usuario).
   * Lo usa el cierre de sesión (FRONT-03 tarea 6); el catálogo no se toca.
   */
  async eliminarTodos(): Promise<void> {
    const paradas = await database
      .get<ItinerarioParada>(NOMBRES_TABLAS.itinerarioParadas)
      .query()
      .fetch();
    const itinerarios = await this.coleccion.query().fetch();

    if (paradas.length === 0 && itinerarios.length === 0) {
      return;
    }

    await database.write(async () => {
      await database.batch(
        ...paradas.map((parada) => parada.prepareDestroyPermanently()),
        ...itinerarios.map((itinerario) => itinerario.prepareDestroyPermanently()),
      );
    });
  }
}
