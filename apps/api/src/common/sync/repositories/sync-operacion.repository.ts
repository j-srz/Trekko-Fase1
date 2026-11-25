import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { GestorTransaccional } from '../sync-handler.interface';

export type EstadoSyncPersistido = 'ok' | 'rechazada';

/** Fila leída de `sync_operacion` (DB-04). */
export interface OperacionRegistrada {
  opId: string;
  usuarioId: string;
  tipo: string;
  estado: EstadoSyncPersistido;
  resultado: Record<string, unknown> | null;
  motivo: string | null;
}

export interface DatosOperacionSync {
  opId: string;
  usuarioId: string;
  tipo: string;
  ocurridoEn: Date;
}

interface FilaSync {
  op_id: string;
  usuario_id: string;
  tipo: string;
  estado: EstadoSyncPersistido;
  resultado: Record<string, unknown> | null;
  motivo_rechazo: string | null;
}

const COLUMNAS = `
  op_id,
  usuario_id,
  tipo,
  estado,
  resultado,
  motivo_rechazo
`;

/**
 * Acceso a `sync_operacion` (DB-04). Único lugar de `common/sync` con SQL.
 *
 * `usuario_id` vincula la operación con su dueño: un `opId` reutilizado por
 * otra cuenta se rechaza sin exponer el resultado original.
 */
@Injectable()
export class SyncOperacionRepository {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorOp(
    opId: string,
    manager?: GestorTransaccional,
  ): Promise<OperacionRegistrada | null> {
    const filas = await this.consultar<FilaSync[]>(
      manager,
      `SELECT ${COLUMNAS} FROM sync_operacion WHERE op_id = $1::uuid`,
      [opId],
    );
    const fila = filas[0];
    return fila ? aOperacion(fila) : null;
  }

  /**
   * Reclama el `op_id` con la fila provisional de la operación. Devuelve
   * `false` si otro request lo insertó primero (PK `op_id`), lo que permite
   * resolver la concurrencia sin reejecutar la lógica de negocio.
   */
  async reclamar(
    datos: DatosOperacionSync,
    manager: GestorTransaccional,
  ): Promise<boolean> {
    const filas = await manager.query<Array<{ op_id: string }>>(
      `
        INSERT INTO sync_operacion (op_id, usuario_id, tipo, estado, ocurrido_en)
        VALUES ($1::uuid, $2::uuid, $3, 'ok', $4::timestamptz)
        ON CONFLICT (op_id) DO NOTHING
        RETURNING op_id
      `,
      [datos.opId, datos.usuarioId, datos.tipo, datos.ocurridoEn],
    );
    return filas.length > 0;
  }

  /** Cierra el reclamo con el resultado (o el motivo) definitivo. */
  async marcarResultado(
    opId: string,
    resultado: Record<string, unknown> | null,
    motivo: string | null,
    manager: GestorTransaccional,
  ): Promise<void> {
    await manager.query(
      `
        UPDATE sync_operacion
        SET estado = $2,
            resultado = $3::jsonb,
            motivo_rechazo = $4
        WHERE op_id = $1::uuid
      `,
      [
        opId,
        motivo ? 'rechazada' : 'ok',
        resultado ? JSON.stringify(resultado) : null,
        motivo,
      ],
    );
  }

  /**
   * Registra una operación rechazada sin abrir transacción de negocio
   * (tipo desconocido, datos inválidos, excepción inesperada). La
   * idempotencia la garantiza `ON CONFLICT (op_id) DO NOTHING`.
   */
  async registrarRechazo(
    datos: DatosOperacionSync,
    motivo: string,
    manager?: GestorTransaccional,
  ): Promise<boolean> {
    const filas = await this.consultar<Array<{ op_id: string }>>(
      manager,
      `
        INSERT INTO sync_operacion (
          op_id, usuario_id, tipo, estado, resultado, motivo_rechazo, ocurrido_en
        )
        VALUES ($1::uuid, $2::uuid, $3, 'rechazada', NULL, $4, $5::timestamptz)
        ON CONFLICT (op_id) DO NOTHING
        RETURNING op_id
      `,
      [datos.opId, datos.usuarioId, datos.tipo, motivo, datos.ocurridoEn],
    );
    return filas.length > 0;
  }

  private consultar<T>(
    manager: GestorTransaccional | undefined,
    sql: string,
    parametros: unknown[],
  ): Promise<T> {
    return manager
      ? manager.query<T>(sql, parametros)
      : this.dataSource.query<T>(sql, parametros);
  }
}

function aOperacion(fila: FilaSync): OperacionRegistrada {
  return {
    opId: fila.op_id,
    usuarioId: fila.usuario_id,
    tipo: fila.tipo,
    estado: fila.estado,
    resultado: fila.resultado ?? null,
    motivo: fila.motivo_rechazo ?? null,
  };
}
