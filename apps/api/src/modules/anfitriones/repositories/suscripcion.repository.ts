import { Injectable } from '@nestjs/common';
import {
  EstadoSuscripcion,
  PlanSuscripcion,
  type SuscripcionAdmin,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';

/** Fila cruda de `suscripcion` (snake_case). */
export interface FilaSuscripcion {
  id: string;
  negocio_id: string;
  plan: PlanSuscripcion;
  estado: EstadoSuscripcion;
  vigencia_inicio: string | null;
  vigencia_fin: string | null;
  monto_mxn: string;
  enlace_pago: string | null;
  referencia_pasarela: string | null;
  created_at: Date;
  updated_at?: Date;
}

export interface DatosNuevaSuscripcion {
  id: string;
  negocioId: string;
  plan: PlanSuscripcion;
  montoMxn: number;
  enlacePago: string;
  referenciaPasarela: string;
}

/**
 * ÚNICO acceso a la tabla `suscripcion` (01 §2.2 R3). Cada operación de estado
 * es una sentencia atómica; las transiciones se validan en el servicio.
 */
@Injectable()
export class SuscripcionRepository {
  constructor(private readonly dataSource: DataSource) {}

  async crear(datos: DatosNuevaSuscripcion): Promise<FilaSuscripcion> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      `
        INSERT INTO suscripcion (
          id, negocio_id, plan, estado, monto_mxn, enlace_pago, referencia_pasarela
        )
        VALUES ($1::uuid, $2::uuid, $3::plan_suscripcion, 'pendiente', $4, $5, $6)
        RETURNING *
      `,
      [
        datos.id,
        datos.negocioId,
        datos.plan,
        datos.montoMxn,
        datos.enlacePago,
        datos.referenciaPasarela,
      ],
    );

    return filas[0];
  }

  async buscarPorId(id: string): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      'SELECT * FROM suscripcion WHERE id = $1::uuid',
      [id],
    );
    return filas[0] ?? null;
  }

  async buscarPorReferencia(
    referencia: string,
  ): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      'SELECT * FROM suscripcion WHERE referencia_pasarela = $1',
      [referencia],
    );
    return filas[0] ?? null;
  }

  /** Suscripción activa o pendiente del negocio (para evitar duplicados). */
  async buscarAbierta(negocioId: string): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      `
        SELECT * FROM suscripcion
        WHERE negocio_id = $1::uuid
          AND estado IN ('activa', 'pendiente')
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [negocioId],
    );
    return filas[0] ?? null;
  }

  async buscarActiva(negocioId: string): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      `
        SELECT * FROM suscripcion
        WHERE negocio_id = $1::uuid AND estado = 'activa'
        LIMIT 1
      `,
      [negocioId],
    );
    return filas[0] ?? null;
  }

  /**
   * `pendiente → activa` con vigencia de un mes calendario. Devuelve `null`
   * si la suscripción ya no estaba pendiente (carrera con el webhook).
   */
  async activar(id: string, hoy: string): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      `
        UPDATE suscripcion
        SET estado = 'activa',
            vigencia_inicio = $2::date,
            vigencia_fin = ($2::date + INTERVAL '1 month')::date
        WHERE id = $1::uuid AND estado = 'pendiente'
        RETURNING *
      `,
      [id, hoy],
    );
    return filas[0] ?? null;
  }

  /**
   * `activa|pendiente → cancelada`. Si aún no tenía fin de vigencia, se fija
   * la fecha de hoy para dejar el histórico coherente.
   */
  async cancelar(id: string, hoy: string): Promise<FilaSuscripcion | null> {
    const filas = await this.dataSource.query<FilaSuscripcion[]>(
      `
        UPDATE suscripcion
        SET estado = 'cancelada',
            vigencia_fin = COALESCE(vigencia_fin, $2::date)
        WHERE id = $1::uuid AND estado IN ('activa', 'pendiente')
        RETURNING *
      `,
      [id, hoy],
    );
    return filas[0] ?? null;
  }

  /**
   * Marca vencidas las activas cuyo fin es anterior a `hoy` y devuelve las
   * filas afectadas para emitir un evento por negocio.
   */
  async marcarVencidas(
    hoy: string,
  ): Promise<Array<{ id: string; negocio_id: string }>> {
    return this.dataSource.query<Array<{ id: string; negocio_id: string }>>(
      `
        UPDATE suscripcion
        SET estado = 'vencida'
        WHERE estado = 'activa' AND vigencia_fin < $1::date
        RETURNING id, negocio_id
      `,
      [hoy],
    );
  }

  /** Mapea la fila cruda a la forma pública del panel interno. */
  aDto(fila: FilaSuscripcion): SuscripcionAdmin {
    return {
      id: fila.id,
      negocioId: fila.negocio_id,
      plan: fila.plan,
      estado: fila.estado,
      vigenciaInicio: fila.vigencia_inicio,
      vigenciaFin: fila.vigencia_fin,
      montoMxn: Number(fila.monto_mxn),
      enlacePago: fila.enlace_pago,
      referenciaPasarela: fila.referencia_pasarela,
      creadaEn: new Date(fila.created_at).toISOString(),
    };
  }
}
