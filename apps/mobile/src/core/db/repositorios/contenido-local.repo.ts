import { Q } from '@nozbe/watermelondb';

import { database } from '../database';
import { AporteLocal, ResenaLocal } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/** Datos de una reseña propia que se guarda antes de sincronizar. */
export interface ResenaPendiente {
  opId: string;
  fichaId: string;
  usuarioId: string | null;
  checkInId: string | null;
  calificacion: number;
  texto: string | null;
  origen: string;
}

/** Datos de un aporte propio que se guarda antes de sincronizar. */
export interface AportePendiente {
  opId: string;
  fichaId: string;
  usuarioId: string | null;
  tipo: string;
  texto: string | null;
  duracionMin: number | null;
  fotos: string[];
}

/**
 * OLA-4-B2 — cola local de reseñas y aportes.
 *
 * El `opId` es el id local y viaja a `/sync` para que el servidor aplique la
 * operación una sola vez. Las tablas conservan el contenido para pintarlo sin
 * red; `estado_sync` refleja el resultado del push.
 */
export class ContenidoLocalRepo {
  private get resenas() {
    return database.get<ResenaLocal>(NOMBRES_TABLAS.resenas);
  }

  private get aportes() {
    return database.get<AporteLocal>(NOMBRES_TABLAS.aportes);
  }

  async guardarResenaPendiente(datos: ResenaPendiente): Promise<void> {
    const existente = await this.resenas.find(datos.opId).catch(() => null);
    const aplicar = (fila: ResenaLocal) => {
      fila.opId = datos.opId;
      fila.fichaId = datos.fichaId;
      fila.usuarioId = datos.usuarioId;
      fila.checkInId = datos.checkInId;
      fila.calificacion = datos.calificacion;
      fila.texto = datos.texto;
      fila.origen = datos.origen;
      fila.oculta = false;
      fila.estadoSync = 'pendiente';
      fila.creadoEn = Date.now();
    };
    await database.write(async () => {
      if (existente) {
        await existente.update(aplicar);
      } else {
        await this.resenas.create((fila) => {
          fila._raw.id = datos.opId;
          aplicar(fila);
        });
      }
    });
  }

  async guardarAportePendiente(datos: AportePendiente): Promise<void> {
    const existente = await this.aportes.find(datos.opId).catch(() => null);
    const aplicar = (fila: AporteLocal) => {
      fila.opId = datos.opId;
      fila.fichaId = datos.fichaId;
      fila.usuarioId = datos.usuarioId;
      fila.tipo = datos.tipo;
      fila.texto = datos.texto;
      fila.duracionMin = datos.duracionMin;
      fila.fotosJson = JSON.stringify(datos.fotos);
      fila.estado = 'pendiente';
      fila.estadoSync = 'pendiente';
      fila.creadoEn = Date.now();
    };
    await database.write(async () => {
      if (existente) {
        await existente.update(aplicar);
      } else {
        await this.aportes.create((fila) => {
          fila._raw.id = datos.opId;
          aplicar(fila);
        });
      }
    });
  }

  async marcarResena(opId: string, estado: 'ok' | 'rechazada'): Promise<void> {
    const fila = await this.resenas.find(opId).catch(() => null);
    if (fila) {
      await database.write(async () => {
        await fila.update((registro) => {
          registro.estadoSync = estado;
        });
      });
    }
  }

  async marcarAporte(opId: string, estado: 'ok' | 'rechazada'): Promise<void> {
    const fila = await this.aportes.find(opId).catch(() => null);
    if (fila) {
      await database.write(async () => {
        await fila.update((registro) => {
          registro.estadoSync = estado;
        });
      });
    }
  }

  async resenasPendientes(fichaId: string): Promise<ResenaLocal[]> {
    return this.resenas
      .query(Q.where('ficha_id', fichaId), Q.where('estado_sync', 'pendiente'))
      .fetch();
  }

  async aportesPendientes(fichaId: string): Promise<AporteLocal[]> {
    return this.aportes
      .query(Q.where('ficha_id', fichaId), Q.where('estado_sync', 'pendiente'))
      .fetch();
  }

  /** Borra el contenido local de un usuario al cerrar sesión. */
  async limpiar(): Promise<void> {
    const [resenas, aportes] = await Promise.all([
      this.resenas.query().fetch(),
      this.aportes.query().fetch(),
    ]);
    if (resenas.length === 0 && aportes.length === 0) {
      return;
    }
    await database.write(async () => {
      await database.batch(
        ...resenas.map((fila) => fila.prepareDestroyPermanently()),
        ...aportes.map((fila) => fila.prepareDestroyPermanently()),
      );
    });
  }
}
