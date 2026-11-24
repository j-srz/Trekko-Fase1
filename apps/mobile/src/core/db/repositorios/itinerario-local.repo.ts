import { database } from '../database';
import { Itinerario } from '../modelos';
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
    await this.coleccion.create((m) => {
      m._raw.id = itinerario.id;
      m.titulo = itinerario.titulo;
      m.propuestaJson = itinerario.propuesta;
      m.creadoEn = itinerario.creadoEn;
    });
  }

  async eliminar(id: string): Promise<void> {
    const existente = await this.coleccion.find(id).catch(() => null);
    if (existente) {
      await existente.destroyPermanently();
    }
  }

  async obtener(id: string): Promise<Itinerario | null> {
    return this.coleccion.find(id).catch(() => null);
  }

  async obtenerTodos(): Promise<Itinerario[]> {
    return this.coleccion.query().fetch();
  }
}
