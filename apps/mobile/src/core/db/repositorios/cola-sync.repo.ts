import { Q } from '@nozbe/watermelondb';
import * as Crypto from 'expo-crypto';

import { database } from '../database';
import { ColaSync } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/** Operación pendiente de push, en la forma que consume el motor de sync. */
export interface OperacionPendiente {
  opId: string;
  tipo: string;
  datos: Record<string, unknown>;
  /** epoch ms; se convierte a ISO al enviar. */
  ocurridoEn: number;
  intentos: number;
}

/**
 * Cola de operaciones offline (FRONT-02 tarea 5). El `opId` (UUID v4) se
 * genera UNA sola vez por operación en `encolar` y se conserva en reintentos.
 */
export class ColaSyncRepo {
  private get coleccion() {
    return database.get<ColaSync>(NOMBRES_TABLAS.colaSync);
  }

  /** Encola una operación y devuelve su `opId` (UUID v4). */
  async encolar(
    tipo: string,
    datos: Record<string, unknown>,
    opIdExistente?: string,
  ): Promise<string> {
    const opId = opIdExistente ?? Crypto.randomUUID();
    const ahora = Date.now();
    await database.write(async () => {
      await this.coleccion.create((op) => {
        op._raw.id = opId;
        op.tipo = tipo;
        op.datosJson = datos;
        op.ocurridoEn = ahora;
        op.estado = 'pendiente';
        op.intentos = 0;
        op.creadoEn = ahora;
      });
    });
    return opId;
  }

  /**
   * Cancela una operación aún pendiente (FRONT-06). Se usa al eliminar un
   * itinerario que todavía no llegó al servidor: sin esto, el `guardar`
   * pendiente lo crearía después del borrado local.
   */
  async cancelar(opId: string): Promise<void> {
    const op = await this.coleccion.find(opId).catch(() => null);
    if (op && op.estado === 'pendiente') {
      await database.write(async () => {
        await op.destroyPermanently();
      });
    }
  }

  /** Operaciones pendientes, en orden de creación, hasta `limite`. */
  async obtenerPendientes(limite: number): Promise<OperacionPendiente[]> {
    const ops = await this.coleccion
      .query(Q.where('estado', 'pendiente'), Q.sortBy('creado_en', Q.asc), Q.take(limite))
      .fetch();
    return ops.map((op) => ({
      opId: op.id,
      tipo: op.tipo,
      datos: op.datosJson,
      ocurridoEn: op.ocurridoEn,
      intentos: op.intentos,
    }));
  }

  async marcarEnviando(opIds: string[]): Promise<void> {
    const ops = await this.coleccion.query(Q.where('id', Q.oneOf(opIds))).fetch();
    await database.write(async () => {
      await database.batch(
        ...ops.map((op) =>
          op.prepareUpdate((o) => {
            o.estado = 'enviando';
          }),
        ),
      );
    });
  }

  async marcarOk(opIds: string[]): Promise<void> {
    const ops = await this.coleccion.query(Q.where('id', Q.oneOf(opIds))).fetch();
    await database.write(async () => {
      await database.batch(
        ...ops.map((op) =>
          op.prepareUpdate((o) => {
            o.estado = 'ok';
            o.ultimoError = null;
          }),
        ),
      );
    });
  }

  async marcarRechazada(opId: string, motivo: string): Promise<void> {
    const op = await this.coleccion.find(opId).catch(() => null);
    if (op) {
      await database.write(async () => {
        await op.update((o) => {
          o.estado = 'rechazada';
          o.ultimoError = motivo;
        });
      });
    }
  }

  /** Tras un fallo de red: vuelve a `pendiente` (conserva `opId`) y suma intento. */
  async marcarErrorReintentar(opIds: string[], error: string): Promise<void> {
    const ops = await this.coleccion.query(Q.where('id', Q.oneOf(opIds))).fetch();
    await database.write(async () => {
      await database.batch(
        ...ops.map((op) =>
          op.prepareUpdate((o) => {
            o.estado = 'pendiente';
            o.intentos += 1;
            o.ultimoError = error;
          }),
        ),
      );
    });
  }

  /**
   * Vacía la cola de operaciones del usuario. Lo usa el cierre de sesión
   * (FRONT-03 tarea 6): las operaciones pendientes de otra cuenta no deben
   * enviarse con la sesión nueva.
   */
  async limpiar(): Promise<void> {
    const ops = await this.coleccion.query().fetch();
    if (ops.length === 0) {
      return;
    }
    await database.write(async () => {
      await database.batch(...ops.map((op) => op.prepareDestroyPermanently()));
    });
  }
}
