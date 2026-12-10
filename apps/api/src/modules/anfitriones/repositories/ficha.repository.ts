import { Injectable } from '@nestjs/common';
import type { ContactoNegocio } from '@trekko/contracts';
import { DataSource } from 'typeorm';

/** Tipo de `ficha` (supertipo de Ola 2). */
export type TipoFicha = 'lugar' | 'evento' | 'actividad' | 'servicio';

/** Contexto de una ficha para resolver contacto y propiedad. */
export interface ContextoFicha {
  ficha_id: string;
  tipo: TipoFicha;
  estado: string;
  nombre: string;
  categoria_id: number | null;
  destino_id: number | null;
  telefono: string | null;
  whatsapp: string | null;
  sitio_web: string | null;
  instagram: string | null;
  negocio_id: string | null;
  negocio_contacto: ContactoNegocio | null;
  prestador_id: string | null;
  prestador_telefono: string | null;
  prestador_whatsapp: string | null;
  prestador_sitio_web: string | null;
  prestador_instagram: string | null;
  prestador_correo_contacto: string | null;
  propietario_usuario_id: string | null;
}

/** Fila del listado `GET /admin/fichas` (soporte del panel §8). */
export interface FilaFichaAdmin {
  id: string;
  tipo: TipoFicha;
  nombre: string;
  estado: string;
  es_ejemplo: boolean;
  categoria_id: number | null;
  categoria_slug: string | null;
  destino_id: number | null;
  precio_min: string | null;
  precio_max: string | null;
  unidad_precio: string | null;
  creado_en: Date;
  actualizado_en: Date;
}

export interface FiltrosFichaAdmin {
  page: number;
  limit: number;
  tipo?: TipoFicha;
  esEjemplo?: boolean;
  estado?: string;
}

export interface ResultadoFichaAdmin {
  filas: FilaFichaAdmin[];
  total: number;
}

/**
 * ÚNICO acceso a la tabla `ficha` desde B5 (01 §2.2 R3). Resuelve el contexto
 * de contacto/propiedad que comparten servicios, actividades, lugares, tarifas
 * y media, y alimenta el listado del panel.
 */
@Injectable()
export class FichaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async buscarContexto(id: string): Promise<ContextoFicha | null> {
    const filas = await this.dataSource.query<ContextoFicha[]>(
      `
        SELECT
          f.id AS ficha_id,
          f.tipo,
          f.estado,
          f.nombre,
          f.categoria_id,
          f.destino_id,
          f.telefono,
          f.whatsapp,
          f.sitio_web,
          f.instagram,
          neg.id AS negocio_id,
          neg.contacto AS negocio_contacto,
          prst.id AS prestador_id,
          prst.telefono AS prestador_telefono,
          prst.whatsapp AS prestador_whatsapp,
          prst.sitio_web AS prestador_sitio_web,
          prst.instagram AS prestador_instagram,
          prst.correo_contacto AS prestador_correo_contacto,
          CASE
            WHEN f.tipo = 'servicio' THEN prst.usuario_id
            ELSE COALESCE(neg.propietario_id, prst.usuario_id)
          END AS propietario_usuario_id
        FROM ficha f
        LEFT JOIN LATERAL (
          SELECT n.*
          FROM negocio n
          WHERE n.id = CASE f.tipo
            WHEN 'lugar' THEN (
              SELECT p.negocio_id FROM poi p WHERE p.ficha_id = f.id
            )
            WHEN 'servicio' THEN (
              SELECT p.negocio_id
              FROM servicio s
              JOIN poi p ON p.id = s.lugar_id
              WHERE s.ficha_id = f.id
            )
            WHEN 'actividad' THEN (
              SELECT COALESCE(
                (SELECT p.negocio_id
                 FROM actividad a
                 JOIN poi p ON p.id = a.lugar_id
                 WHERE a.ficha_id = f.id),
                (SELECT p.negocio_id
                 FROM actividad a
                 JOIN servicio s ON s.ficha_id = a.servicio_id
                 JOIN poi p ON p.id = s.lugar_id
                 WHERE a.ficha_id = f.id)
              )
            )
          END
        ) neg ON true
        LEFT JOIN LATERAL (
          SELECT p.*
          FROM prestador p
          WHERE p.id = CASE f.tipo
            WHEN 'servicio' THEN (
              SELECT s.prestador_id FROM servicio s WHERE s.ficha_id = f.id
            )
            WHEN 'actividad' THEN COALESCE(
              (SELECT s.prestador_id
               FROM actividad a
               JOIN servicio s ON s.ficha_id = a.servicio_id
               WHERE a.ficha_id = f.id),
              (SELECT n.prestador_id
               FROM actividad a
               JOIN poi po ON po.id = a.lugar_id
               JOIN negocio n ON n.id = po.negocio_id
               WHERE a.ficha_id = f.id)
            )
            WHEN 'lugar' THEN (
              SELECT n.prestador_id
              FROM poi po
              JOIN negocio n ON n.id = po.negocio_id
              WHERE po.ficha_id = f.id
            )
          END
        ) prst ON true
        WHERE f.id = $1::uuid
      `,
      [id],
    );
    return filas[0] ?? null;
  }

  async existe(id: string, tipo?: TipoFicha): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1 FROM ficha
          WHERE id = $1::uuid
            AND ($2::text IS NULL OR tipo = $2)
        ) AS existe
      `,
      [id, tipo ?? null],
    );
    return filas[0]?.existe === true;
  }

  /** Borra la ficha; sus subtipos, tarifas y media caen por cascada. */
  async eliminar(id: string): Promise<boolean> {
    const [filas] = await this.dataSource.query<
      [Array<{ id: string }>, number]
    >(`DELETE FROM ficha WHERE id = $1::uuid RETURNING id`, [id]);
    return filas.length > 0;
  }

  /** Declaración de duración de la ficha (E-55). */
  async buscarDuracion(id: string): Promise<{
    duracion_visita_min: number | null;
    duracion_visita_max: number | null;
  } | null> {
    const filas = await this.dataSource.query<
      Array<{
        duracion_visita_min: number | null;
        duracion_visita_max: number | null;
      }>
    >(
      `
        SELECT duracion_visita_min, duracion_visita_max
        FROM ficha
        WHERE id = $1::uuid
      `,
      [id],
    );
    return filas[0] ?? null;
  }

  async listarAdmin(
    filtros: FiltrosFichaAdmin,
  ): Promise<ResultadoFichaAdmin> {
    const parametros: unknown[] = [
      filtros.tipo ?? null,
      filtros.esEjemplo ?? null,
      filtros.estado ?? null,
    ];
    const where = `
      WHERE ($1::text IS NULL OR f.tipo = $1)
        AND ($2::boolean IS NULL OR f.es_ejemplo = $2)
        AND ($3::text IS NULL OR f.estado = $3)
    `;

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `SELECT count(*)::int AS total FROM ficha f ${where}`,
      parametros,
    );

    const filas = await this.dataSource.query<FilaFichaAdmin[]>(
      `
        SELECT
          f.id, f.tipo, f.nombre, f.estado, f.es_ejemplo,
          f.categoria_id, c.slug AS categoria_slug, f.destino_id,
          f.precio_min, f.precio_max, f.unidad_precio,
          f.creado_en, f.actualizado_en
        FROM ficha f
        LEFT JOIN categoria c ON c.id = f.categoria_id
        ${where}
        ORDER BY f.actualizado_en DESC, f.id DESC
        LIMIT $4 OFFSET $5
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }
}
