import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface FilaResena {
  id: string;
  usuario_id: string;
  ficha_id: string;
  check_in_id: string | null;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  oculta: boolean;
  creado_en: Date;
}

export interface DatosNuevaResena {
  usuarioId: string;
  fichaId: string;
  checkInId: string | null;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  /** OLA-4: claves de idempotencia para reintentos offline. */
  opId?: string | null;
}

export interface CriterioValor {
  criterioSlug: string;
  valor: number;
}

/** Fila de reseña pública con el nombre visible del autor. */
export interface FilaResenaPublica {
  id: string;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  creado_en: Date;
  autor_nombre: string;
}

export interface ResultadoResenaPublica {
  filas: FilaResenaPublica[];
  total: number;
}

/** Acceso a `resena`, `resena_criterio` y la función de recálculo. */
@Injectable()
export class ResenaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevaResena): Promise<FilaResena> {
    const filas = await this.dataSource.query<FilaResena[]>(
      `
        INSERT INTO resena (
          usuario_id, ficha_id, check_in_id, calificacion, texto, origen, op_id
        )
        VALUES ($1::uuid, $2::uuid, $3::uuid, $4::smallint, $5, $6, $7::uuid)
        RETURNING *
      `,
      [
        datos.usuarioId,
        datos.fichaId,
        datos.checkInId,
        datos.calificacion,
        datos.texto,
        datos.origen,
        datos.opId ?? null,
      ],
    );
    return filas[0];
  }

  async buscarPorOpId(opId: string): Promise<FilaResena | null> {
    const filas = await this.dataSource.query<FilaResena[]>(
      'SELECT * FROM resena WHERE op_id = $1::uuid',
      [opId],
    );
    return filas[0] ?? null;
  }

  async buscarPorCheckIn(checkInId: string): Promise<FilaResena | null> {
    const filas = await this.dataSource.query<FilaResena[]>(
      'SELECT * FROM resena WHERE check_in_id = $1::uuid',
      [checkInId],
    );
    return filas[0] ?? null;
  }

  async buscarPorId(id: string): Promise<FilaResena | null> {
    const filas = await this.dataSource.query<FilaResena[]>(
      'SELECT * FROM resena WHERE id = $1::uuid',
      [id],
    );
    return filas[0] ?? null;
  }

  /** Reseñas visibles de una ficha, con el nombre del autor y paginación. */
  async listarVisiblesPorFicha(
    fichaId: string,
    page: number,
    limit: number,
  ): Promise<ResultadoResenaPublica> {
    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM resena
        WHERE ficha_id = $1::uuid AND oculta = false
      `,
      [fichaId],
    );

    const filas = await this.dataSource.query<FilaResenaPublica[]>(
      `
        SELECT
          r.id,
          r.calificacion,
          r.texto,
          r.origen,
          r.creado_en,
          u.nombre AS autor_nombre
        FROM resena r
        JOIN usuario u ON u.id = r.usuario_id
        WHERE r.ficha_id = $1::uuid
          AND r.oculta = false
        ORDER BY r.creado_en DESC, r.id DESC
        LIMIT $2 OFFSET $3
      `,
      [fichaId, limit, (page - 1) * limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  async actualizarOculta(id: string, oculta: boolean): Promise<FilaResena | null> {
    const [filas] = await this.dataSource.query<
      [Array<FilaResena>, number]
    >(
      'UPDATE resena SET oculta = $2 WHERE id = $1::uuid RETURNING *',
      [id, oculta],
    );
    return filas[0] ?? null;
  }

  /**
   * Inserta los criterios indicados. Los slugs desconocidos se ignoran; la
   * regla D-08 (precio/servicio/accesibilidad) vive en la presentación.
   */
  async insertarCriterios(
    resenaId: string,
    valores: CriterioValor[],
  ): Promise<void> {
    if (valores.length === 0) {
      return;
    }
    const slugs = [...new Set(valores.map((valor) => valor.criterioSlug))];
    const criterios = await this.dataSource.query<
      Array<{ id: number; slug: string }>
    >('SELECT id, slug FROM criterio WHERE slug = ANY($1::text[])', [slugs]);
    const porSlug = new Map(criterios.map((criterio) => [criterio.slug, criterio.id]));

    for (const valor of valores) {
      const criterioId = porSlug.get(valor.criterioSlug);
      if (criterioId === undefined) {
        continue;
      }
      await this.dataSource.query(
        `
          INSERT INTO resena_criterio (resena_id, criterio_id, valor)
          VALUES ($1::uuid, $2::smallint, $3::smallint)
          ON CONFLICT (resena_id, criterio_id) DO UPDATE SET valor = EXCLUDED.valor
        `,
        [resenaId, criterioId, valor.valor],
      );
    }
  }

  /** Única vía de escribir `ficha.calificacion_ponderada` (B4/OLA2B4-07). */
  async recalcularCalificacion(fichaId: string): Promise<void> {
    await this.dataSource.query('SELECT recalcular_calificacion($1::uuid)', [
      fichaId,
    ]);
  }
}
