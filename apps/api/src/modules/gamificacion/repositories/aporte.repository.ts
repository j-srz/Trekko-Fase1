import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export type EstadoAporte = 'pendiente' | 'aprobado' | 'rechazado';

export interface FilaAporte {
  id: string;
  ficha_id: string;
  usuario_id: string;
  tipo: string;
  texto: string | null;
  duracion_min: number | null;
  fotos: string[];
  estado: EstadoAporte;
  creado_en: Date;
}

export interface DatosNuevoAporte {
  fichaId: string;
  usuarioId: string;
  tipo: string;
  texto: string | null;
  duracionMin: number | null;
  fotos: string[];
  /** OLA-4: clave de idempotencia para reintentos offline. */
  opId?: string | null;
}

export interface FiltrosAporteAdmin {
  page: number;
  limit: number;
  estado?: EstadoAporte;
  fichaId?: string;
}

export interface ResultadoAporteAdmin {
  filas: FilaAporte[];
  total: number;
}

/** Acceso a `aporte` (E-52 / E-57). SQL parametrizado, solo aquí. */
@Injectable()
export class AporteRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevoAporte): Promise<FilaAporte> {
    const filas = await this.dataSource.query<FilaAporte[]>(
      `
        INSERT INTO aporte (
          ficha_id, usuario_id, tipo, texto, duracion_min, fotos, estado, op_id
        )
        VALUES ($1::uuid, $2::uuid, $3, $4, $5::smallint, $6::text[], 'pendiente', $7::uuid)
        RETURNING *
      `,
      [
        datos.fichaId,
        datos.usuarioId,
        datos.tipo,
        datos.texto,
        datos.duracionMin,
        datos.fotos,
        datos.opId ?? null,
      ],
    );
    return filas[0];
  }

  async buscarPorOpId(opId: string): Promise<FilaAporte | null> {
    const filas = await this.dataSource.query<FilaAporte[]>(
      'SELECT * FROM aporte WHERE op_id = $1::uuid',
      [opId],
    );
    return filas[0] ?? null;
  }

  async buscarPorId(id: string): Promise<FilaAporte | null> {
    const filas = await this.dataSource.query<FilaAporte[]>(
      'SELECT * FROM aporte WHERE id = $1::uuid',
      [id],
    );
    return filas[0] ?? null;
  }

  /**
   * `GET /fichas/:id/aportes`: aprobados para todos; el usuario autenticado
   * ve además los propios; admin ve todos.
   */
  async listarPorFicha(
    fichaId: string,
    usuarioId: string | null,
    esAdmin: boolean,
  ): Promise<FilaAporte[]> {
    return this.dataSource.query<FilaAporte[]>(
      `
        SELECT * FROM aporte
        WHERE ficha_id = $1::uuid
          AND (
            $2::boolean
            OR estado = 'aprobado'
            OR ($3::uuid IS NOT NULL AND usuario_id = $3::uuid)
          )
        ORDER BY creado_en DESC, id DESC
      `,
      [fichaId, esAdmin, usuarioId],
    );
  }

  async actualizarEstado(
    id: string,
    estado: EstadoAporte,
  ): Promise<FilaAporte | null> {
    const [filas] = await this.dataSource.query<
      [Array<FilaAporte>, number]
    >(
      'UPDATE aporte SET estado = $2 WHERE id = $1::uuid RETURNING *',
      [id, estado],
    );
    return filas[0] ?? null;
  }

  async listarAdmin(
    filtros: FiltrosAporteAdmin,
  ): Promise<ResultadoAporteAdmin> {
    const parametros: unknown[] = [
      filtros.estado ?? null,
      filtros.fichaId ?? null,
    ];
    const where = `
      WHERE ($1::text IS NULL OR estado = $1)
        AND ($2::uuid IS NULL OR ficha_id = $2::uuid)
    `;

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `SELECT count(*)::int AS total FROM aporte ${where}`,
      parametros,
    );

    const filas = await this.dataSource.query<FilaAporte[]>(
      `
        SELECT * FROM aporte
        ${where}
        ORDER BY creado_en DESC, id DESC
        LIMIT $3 OFFSET $4
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }
}
