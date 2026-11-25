import { Q } from '@nozbe/watermelondb';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { database } from '../database';
import { Itinerario, ItinerarioParada } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/** Estado de sincronización de un itinerario local (FRONT-06). */
export type EstadoSyncItinerario = 'pendiente' | 'ok' | 'rechazada';

/** Datos completos de un itinerario guardado localmente. */
export interface ItinerarioLocal {
  id: string;
  opId: string | null;
  servidorId: string | null;
  titulo: string | null;
  propuesta: ItinerarioPropuesta;
  creadoEn: number;
  estadoSync: EstadoSyncItinerario;
  motivoRechazo: string | null;
}

/** Datos necesarios para crear (o actualizar) un itinerario local. */
export type NuevoItinerarioLocal = ItinerarioLocal;

/** Columnas que afectan a la lista y al detalle de "Mis itinerarios". */
const COLUMNAS_ITINERARIO = [
  'titulo',
  'propuesta_json',
  'creado_en',
  'op_id',
  'servidor_id',
  'estado_sync',
  'motivo_rechazo',
];

/**
 * Acceso local a itinerarios (FRONT-02 tarea 5, ampliado en FRONT-06).
 *
 * Toda escritura ocurre dentro de `database.write(...)` (F0202-13). El `id`
 * local es el `opId` de la operación de guardado, de modo que el estado de
 * sincronización se pueda correlacionar sin ambigüedad.
 */
export class ItinerarioLocalRepo {
  private get coleccion() {
    return database.get<Itinerario>(NOMBRES_TABLAS.itinerarios);
  }

  /** Crea o actualiza un itinerario local (idempotente por `id`). */
  async crear(itinerario: NuevoItinerarioLocal): Promise<void> {
    const existente = await this.coleccion.find(itinerario.id).catch(() => null);
    await database.write(async () => {
      if (existente) {
        await existente.update((m) => {
          this.aplicar(m, itinerario);
        });
        return;
      }
      await this.coleccion.create((m) => {
        m._raw.id = itinerario.id;
        this.aplicar(m, itinerario);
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
    return this.coleccion.query(Q.sortBy('creado_en', Q.desc)).fetch();
  }

  /**
   * Suscripción observable de la lista local. Emite de inmediato y cuando
   * cambia el estado de sync o la propuesta.
   */
  observarTodos(oyente: (itinerarios: Itinerario[]) => void): () => void {
    return this.coleccion
      .query(Q.sortBy('creado_en', Q.desc))
      .experimentalSubscribeWithColumns(COLUMNAS_ITINERARIO, oyente);
  }

  /**
   * Aplica el resultado de `POST /sync` a un itinerario local. Las operaciones
   * que no son de itinerarios no tienen fila y se ignoran.
   */
  async aplicarResultadoSync(
    opId: string,
    estado: 'ok' | 'rechazada',
    servidorId?: string,
    motivo?: string,
  ): Promise<void> {
    const itinerario = await this.buscarPorOp(opId);
    if (!itinerario) {
      return;
    }
    await database.write(async () => {
      await itinerario.update((m) => {
        m.estadoSync = estado;
        m.motivoRechazo = estado === 'rechazada' ? motivo ?? null : null;
        if (servidorId !== undefined) {
          m.servidorId = servidorId;
        }
      });
    });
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

  private async buscarPorOp(opId: string): Promise<Itinerario | null> {
    const porOp = await this.coleccion
      .query(Q.where('op_id', opId))
      .fetch()
      .catch(() => []);
    if (porOp.length > 0) {
      return porOp[0] ?? null;
    }
    // Respaldo: el id local es el opId desde FRONT-06.
    return this.coleccion.find(opId).catch(() => null);
  }

  private aplicar(m: Itinerario, itinerario: NuevoItinerarioLocal): void {
    m.titulo = itinerario.titulo;
    m.propuestaJson = itinerario.propuesta;
    m.creadoEn = itinerario.creadoEn;
    m.opId = itinerario.opId;
    m.servidorId = itinerario.servidorId;
    m.estadoSync = itinerario.estadoSync;
    m.motivoRechazo = itinerario.motivoRechazo;
  }
}
