import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EstadoRuta, TipoRuta } from '@trekko/contracts';

export interface FilaRutaParada {
  poiId: string;
  orden: number;
  duracionVisitaMin: number;
  nombre: string;
  categoriaSlug: string;
  costoPromedio: number;
}

export interface FilaRuta {
  id: string;
  autor_id: string;
  autor_nombre: string;
  tipo: TipoRuta;
  estado: EstadoRuta;
  titulo: string;
  descripcion: string | null;
  municipio_id: number;
  costo_estimado: string;
  duracion_min: number;
  usos: number;
  publicada_en: Date | null;
  created_at: Date;
  updated_at: Date;
  /** Autoría (OLA-2-B4): rutas existentes = versión 1, no derivadas. */
  ruta_origen_id: string | null;
  version: number;
  es_derivada: boolean;
  atribucion: string | null;
  paradas: FilaRutaParada[];
}

export interface ParadaRutaDatos {
  poiId: string;
  orden: number;
  duracionVisitaMin: number;
}

export interface DatosNuevaRuta {
  autorId: string;
  tipo: TipoRuta;
  titulo: string;
  descripcion: string | null;
  municipioId: number;
  costoEstimado: number;
  duracionMin: number;
  paradas: ParadaRutaDatos[];
}

export interface CambiosRuta {
  titulo?: string;
  descripcion?: string | null;
  municipioId?: number;
  costoEstimado?: number;
  duracionMin?: number;
  paradas?: ParadaRutaDatos[];
}

/** OLA-2-B4: datos para crear una ruta derivada de otra. */
export interface DatosDerivacion {
  origenId: string;
  autorId: string;
  titulo: string;
  atribucion: string;
}

export interface FiltrosRutas {
  municipioId?: number;
  tipo?: TipoRuta;
  page: number;
  limit: number;
}

interface ResultadoRutas {
  filas: FilaRuta[];
  total: number;
}

const SELECT_RUTA = `
  SELECT
    r.id,
    r.autor_id,
    u.nombre AS autor_nombre,
    r.tipo,
    r.estado,
    r.titulo,
    r.descripcion,
    r.municipio_id,
    r.costo_estimado,
    r.duracion_min,
    r.usos,
    r.publicada_en,
    r.created_at,
    r.updated_at,
    r.ruta_origen_id,
    r.version,
    r.es_derivada,
    r.atribucion,
    COALESCE(
      json_agg(
        json_build_object(
          'poiId', rp.poi_id,
          'orden', rp.orden,
          'duracionVisitaMin', rp.duracion_visita_min,
          'nombre', p.nombre,
          'categoriaSlug', c.slug,
          'costoPromedio', p.costo_promedio
        )
        ORDER BY rp.orden
      ) FILTER (WHERE rp.poi_id IS NOT NULL),
      '[]'::json
    ) AS paradas
  FROM ruta r
  JOIN usuario u ON u.id = r.autor_id
  LEFT JOIN ruta_poi rp ON rp.ruta_id = r.id
  LEFT JOIN poi p ON p.id = rp.poi_id
  LEFT JOIN categoria c ON c.id = p.categoria_id
`;

/**
 * Acceso a `ruta` y `ruta_poi` (DB-04). Único lugar del módulo con SQL de
 * rutas. Todas las operaciones van parametrizadas.
 */
@Injectable()
export class RutaRepository {
  constructor(private readonly dataSource: DataSource) {}

  /** Alta de una ruta en borrador con sus paradas, en una transacción. */
  async insertar(datos: DatosNuevaRuta): Promise<FilaRuta> {
    const id = await this.dataSource.transaction(async (manager) => {
      const creadas = await manager.query<Array<{ id: string }>>(
        `
          INSERT INTO ruta (
            autor_id, tipo, estado, titulo, descripcion, municipio_id,
            costo_estimado, duracion_min
          )
          VALUES ($1::uuid, $2::tipo_ruta, 'borrador', $3, $4, $5::smallint, $6, $7)
          RETURNING id
        `,
        [
          datos.autorId,
          datos.tipo,
          datos.titulo,
          datos.descripcion,
          datos.municipioId,
          datos.costoEstimado,
          datos.duracionMin,
        ],
      );
      const rutaId = creadas[0]?.id;
      if (!rutaId) {
        throw new Error('No se pudo crear la ruta.');
      }

      for (const parada of datos.paradas) {
        await manager.query(
          `
            INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
            VALUES ($1::uuid, $2::uuid, $3::smallint, $4::smallint)
          `,
          [
            rutaId,
            parada.poiId,
            parada.orden,
            parada.duracionVisitaMin,
          ],
        );
      }

      return rutaId;
    });

    const fila = await this.buscarPorId(id);
    if (!fila) {
      throw new Error('La ruta recién creada no se pudo releer.');
    }
    return fila;
  }

  /**
   * OLA-2-B4: crea una ruta derivada con el mismo conjunto de paradas.
   * No modifica la original: solo lee su versión y copia sus datos; `usos` y
   * `guardados` de la nueva empiezan en cero. La original conserva los suyos.
   */
  async derivar(datos: DatosDerivacion): Promise<FilaRuta | null> {
    const id = await this.dataSource.transaction(async (manager) => {
      const creadas = await manager.query<Array<{ id: string }>>(
        `
          INSERT INTO ruta (
            autor_id, tipo, estado, titulo, descripcion, municipio_id,
            costo_estimado, duracion_min, usos, guardados,
            ruta_origen_id, version, es_derivada, atribucion
          )
          SELECT
            $1::uuid, 'comunitaria', 'borrador', $3, o.descripcion,
            o.municipio_id, o.costo_estimado, o.duracion_min, 0, 0,
            o.id, o.version + 1, true, $4
          FROM ruta o
          WHERE o.id = $2::uuid
          RETURNING id
        `,
        [datos.autorId, datos.origenId, datos.titulo, datos.atribucion],
      );
      const nuevaId = creadas[0]?.id;
      if (!nuevaId) {
        return null;
      }

      await manager.query(
        `
          INSERT INTO ruta_poi (ruta_id, poi_id, ficha_id, orden, duracion_visita_min)
          SELECT $1::uuid, rp.poi_id, rp.ficha_id, rp.orden, rp.duracion_visita_min
          FROM ruta_poi rp
          WHERE rp.ruta_id = $2::uuid
        `,
        [nuevaId, datos.origenId],
      );

      return nuevaId;
    });

    if (!id) {
      return null;
    }
    return this.buscarPorId(id);
  }

  /** Ruta por id en cualquier estado (la visibilidad la decide el servicio). */
  async buscarPorId(id: string): Promise<FilaRuta | null> {
    const filas = await this.dataSource.query<FilaRuta[]>(
      `
        ${SELECT_RUTA}
        WHERE r.id = $1::uuid
        GROUP BY r.id, u.id
      `,
      [id],
    );
    return filas[0] ?? null;
  }

  /** E-15: solo rutas publicadas, paginadas y filtradas. */
  async listar(filtros: FiltrosRutas): Promise<ResultadoRutas> {
    const condiciones = [`r.estado = 'publicada'`];
    const parametros: unknown[] = [];

    if (filtros.municipioId !== undefined) {
      parametros.push(filtros.municipioId);
      condiciones.push(`r.municipio_id = $${parametros.length}::smallint`);
    }
    if (filtros.tipo !== undefined) {
      parametros.push(filtros.tipo);
      condiciones.push(`r.tipo = $${parametros.length}::tipo_ruta`);
    }

    const where = `WHERE ${condiciones.join(' AND ')}`;

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `SELECT count(*)::int AS total FROM ruta r ${where}`,
      parametros,
    );

    const parametrosPagina = [
      ...parametros,
      filtros.limit,
      (filtros.page - 1) * filtros.limit,
    ];
    const filas = await this.dataSource.query<FilaRuta[]>(
      `
        ${SELECT_RUTA}
        ${where}
        GROUP BY r.id, u.id
        ORDER BY r.publicada_en DESC NULLS LAST, r.id DESC
        LIMIT $${parametrosPagina.length - 1} OFFSET $${parametrosPagina.length}
      `,
      parametrosPagina,
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  /**
   * Actualización de un borrador. Si llegan `paradas`, se reemplazan todas
   * dentro de la misma transacción.
   */
  async actualizar(id: string, cambios: CambiosRuta): Promise<FilaRuta | null> {
    const actualizada = await this.dataSource.transaction(async (manager) => {
      const asignaciones: string[] = [];
      const parametros: unknown[] = [];

      if (cambios.titulo !== undefined) {
        parametros.push(cambios.titulo);
        asignaciones.push(`titulo = $${parametros.length}`);
      }
      if (cambios.descripcion !== undefined) {
        parametros.push(cambios.descripcion);
        asignaciones.push(`descripcion = $${parametros.length}`);
      }
      if (cambios.municipioId !== undefined) {
        parametros.push(cambios.municipioId);
        asignaciones.push(`municipio_id = $${parametros.length}::smallint`);
      }
      if (cambios.costoEstimado !== undefined) {
        parametros.push(cambios.costoEstimado);
        asignaciones.push(`costo_estimado = $${parametros.length}`);
      }
      if (cambios.duracionMin !== undefined) {
        parametros.push(cambios.duracionMin);
        asignaciones.push(`duracion_min = $${parametros.length}`);
      }

      if (asignaciones.length > 0) {
        parametros.push(id);
        const [filas] = await manager.query<[Array<{ id: string }>, number]>(
          `
            UPDATE ruta
            SET ${asignaciones.join(', ')}
            WHERE id = $${parametros.length}::uuid
            RETURNING id
          `,
          parametros,
        );
        if (filas.length === 0) {
          return false;
        }
      }

      if (cambios.paradas !== undefined) {
        await manager.query('DELETE FROM ruta_poi WHERE ruta_id = $1::uuid', [
          id,
        ]);
        for (const parada of cambios.paradas) {
          await manager.query(
            `
              INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
              VALUES ($1::uuid, $2::uuid, $3::smallint, $4::smallint)
            `,
            [id, parada.poiId, parada.orden, parada.duracionVisitaMin],
          );
        }
      }

      return true;
    });

    if (!actualizada) {
      return null;
    }
    return this.buscarPorId(id);
  }

  /**
   * `borrador → validada → publicada` en UNA transacción (BACK-04 §6.5).
   * Devuelve `false` si la ruta ya no estaba en borrador.
   */
  async transicionarPublicacion(id: string): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const [validadas] = await manager.query<
        [Array<{ id: string }>, number]
      >(
        `
          UPDATE ruta
          SET estado = 'validada'
          WHERE id = $1::uuid AND estado = 'borrador'
          RETURNING id
        `,
        [id],
      );
      if (validadas.length === 0) {
        return false;
      }

      const [publicadas] = await manager.query<
        [Array<{ id: string }>, number]
      >(
        `
          UPDATE ruta
          SET estado = 'publicada', publicada_en = now()
          WHERE id = $1::uuid AND estado = 'validada'
          RETURNING id
        `,
        [id],
      );
      return publicadas.length > 0;
    });
  }

  /** E-19: incrementa contador de usos una sola vez por usuario y ruta. */
  async incrementarUsos(id: string): Promise<void> {
    await this.dataSource.query(
      'UPDATE ruta SET usos = usos + 1 WHERE id = $1::uuid',
      [id],
    );
  }

  /**
   * Distancias PostGIS (geography, metros) entre paradas consecutivas.
   * La fórmula de costo/duración vive en `CalculoRutaService`.
   */
  async distanciasConsecutivas(poiIds: readonly string[]): Promise<number[]> {
    const distancias: number[] = [];
    for (let indice = 1; indice < poiIds.length; indice += 1) {
      const filas = await this.dataSource.query<Array<{ metros: number }>>(
        `
          SELECT ST_Distance(a.ubicacion::geography, b.ubicacion::geography) AS metros
          FROM poi a, poi b
          WHERE a.id = $1::uuid AND b.id = $2::uuid
        `,
        [poiIds[indice - 1], poiIds[indice]],
      );
      distancias.push(Number(filas[0]?.metros ?? 0));
    }
    return distancias;
  }
}
