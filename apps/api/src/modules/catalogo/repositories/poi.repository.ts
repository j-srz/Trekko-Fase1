import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { ContactoPoi, Horario, PuntuacionPoiPeticion } from '@trekko/contracts';

/** Filtros de `GET /pois/cercanos` ya validados por el DTO. */
export interface FiltrosCercanos {
  lat: number;
  lng: number;
  radioM: number;
  categoriaSlugs?: string[];
  costoMax?: number;
  municipioId?: number;
  orden: 'distancia' | 'destacado';
}

/** Filtros de `GET /pois` (listado y delta). */
export interface FiltrosListado {
  municipioId?: number;
  categoriaSlugs?: string[];
  costoMax?: number;
  q?: string;
  /** `undefined` = listado normal (solo activos). */
  actualizadoDesde?: Date;
  page: number;
  limit: number;
}

/** Proyección común de un POI para los listados. */
export interface FilaPoiResumen {
  id: string;
  nombre: string;
  categoria_id: number;
  categoria_slug: string;
  categoria_nombre: string;
  municipio_id: number;
  lat: number;
  lng: number;
  costo_promedio: string;
  destacado: boolean;
  puntuacion_visible: string | null;
  num_resenas: number;
  contacto: ContactoPoi;
  horario: Horario;
  distancia_m?: number;
}

/** Proyección de E-10: añade baja lógica y marca de actualización. */
export interface FilaPoiDelta extends FilaPoiResumen {
  activo: boolean;
  actualizado_en: Date;
}

/** Proyección de E-09. */
export interface FilaPoiDetalle extends FilaPoiResumen {
  descripcion: string | null;
  direccion: string | null;
  fotos: string[];
  duracion_visita_min: number;
  punto_seguro: boolean;
  negocio_id: string | null;
  negocio_nombre: string | null;
  negocio_verificado: boolean | null;
}

/** Proyección de `CatalogoService.obtenerPoisPorIds` (BACK-04). */
export interface FilaPoiCatalogo {
  id: string;
  nombre: string;
  categoria_slug: string;
  municipio_id: number;
  lat: number;
  lng: number;
  costo_promedio: string;
  duracion_visita_min: number;
  horario: Horario;
  punto_seguro: boolean;
  activo: boolean;
  negocio_id: string | null;
}

export interface ResultadoListado {
  filas: FilaPoiDelta[];
  total: number;
}

interface UbicacionPoi {
  id: string;
  categoria_id: number;
  lat: number;
  lng: number;
}

/** Selección común de columnas para listados (sin datos de usuario). */
const COLUMNAS_RESUMEN = `
  p.id,
  p.nombre,
  p.municipio_id,
  ST_Y(p.ubicacion) AS lat,
  ST_X(p.ubicacion) AS lng,
  p.costo_promedio,
  p.destacado,
  p.puntuacion_visible,
  p.num_resenas,
  p.contacto,
  p.horario,
  c.id AS categoria_id,
  c.slug AS categoria_slug,
  c.nombre AS categoria_nombre
`;

/**
 * Acceso a `poi` (DB-02). ÚNICO lugar del módulo con SQL.
 * Todas las consultas usan parámetros posicionales de PostgreSQL.
 */
@Injectable()
export class PoiRepository {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Candidatos dentro del radio, sin paginar: `abiertoEn` se filtra en el
   * servicio con `HorarioService` (decisión B0103-06). Orden por lista
   * blanca (`switch`), nunca por interpolación de datos del cliente.
   */
  async buscarCercanos(filtros: FiltrosCercanos): Promise<FilaPoiResumen[]> {
    let orden: string;
    switch (filtros.orden) {
      case 'destacado':
        orden = 'ORDER BY p.destacado DESC, distancia_m ASC';
        break;
      case 'distancia':
      default:
        orden = 'ORDER BY distancia_m ASC';
        break;
    }

    return this.dataSource.query<FilaPoiResumen[]>(
      `
        SELECT
          ${COLUMNAS_RESUMEN},
          ST_Distance(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
          ) AS distancia_m
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        WHERE p.activo = true
          AND ST_DWithin(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
            $3
          )
          AND ($4::text[] IS NULL OR c.slug = ANY($4))
          AND ($5::numeric IS NULL OR p.costo_promedio <= $5)
          AND ($6::smallint IS NULL OR p.municipio_id = $6)
        ${orden}
      `,
      [
        filtros.lng,
        filtros.lat,
        filtros.radioM,
        filtros.categoriaSlugs ?? null,
        filtros.costoMax ?? null,
        filtros.municipioId ?? null,
      ],
    );
  }

  /**
   * Listado paginado de E-10. Sin `actualizadoDesde` solo activos; con él
   * incluye inactivos y ordena por `updated_at ASC, id ASC` para que la
   * paginación sea estable (decisión B0103-08).
   */
  async buscarListado(filtros: FiltrosListado): Promise<ResultadoListado> {
    const condiciones: string[] = [];
    const parametros: unknown[] = [];

    if (filtros.actualizadoDesde) {
      parametros.push(filtros.actualizadoDesde);
      condiciones.push(`p.updated_at > $${parametros.length}::timestamptz`);
    } else {
      condiciones.push('p.activo = true');
    }

    if (filtros.municipioId !== undefined) {
      parametros.push(filtros.municipioId);
      condiciones.push(`p.municipio_id = $${parametros.length}::smallint`);
    }

    if (filtros.categoriaSlugs && filtros.categoriaSlugs.length > 0) {
      parametros.push(filtros.categoriaSlugs);
      condiciones.push(`c.slug = ANY($${parametros.length}::text[])`);
    }

    if (filtros.costoMax !== undefined) {
      parametros.push(filtros.costoMax);
      condiciones.push(`p.costo_promedio <= $${parametros.length}::numeric`);
    }

    if (filtros.q && filtros.q.length > 0) {
      parametros.push(`%${filtros.q}%`);
      condiciones.push(
        `(p.nombre ILIKE $${parametros.length} OR p.descripcion ILIKE $${parametros.length})`,
      );
    }

    const where = `WHERE ${condiciones.join(' AND ')}`;
    const orden = filtros.actualizadoDesde
      ? 'ORDER BY p.updated_at ASC, p.id ASC'
      : 'ORDER BY p.destacado DESC, p.nombre ASC';

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        ${where}
      `,
      parametros,
    );

    const parametrosPagina = [
      ...parametros,
      filtros.limit,
      (filtros.page - 1) * filtros.limit,
    ];

    const filas = await this.dataSource.query<FilaPoiDelta[]>(
      `
        SELECT
          ${COLUMNAS_RESUMEN},
          p.activo,
          p.updated_at AS actualizado_en
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        ${where}
        ${orden}
        LIMIT $${parametrosPagina.length - 1} OFFSET $${parametrosPagina.length}
      `,
      parametrosPagina,
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  /**
   * Ficha E-09. El `LEFT JOIN negocio` es el único acceso a esa tabla y solo
   * proyecta `{ id, nombre, verificado }`; nunca `suscripcion` ni el
   * propietario (decisión B0103-09).
   */
  async buscarDetalleActivo(id: string): Promise<FilaPoiDetalle | null> {
    const filas = await this.dataSource.query<FilaPoiDetalle[]>(
      `
        SELECT
          ${COLUMNAS_RESUMEN},
          p.descripcion,
          p.direccion,
          p.fotos,
          p.duracion_visita_min,
          p.punto_seguro,
          n.id AS negocio_id,
          n.nombre AS negocio_nombre,
          n.verificado AS negocio_verificado
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        LEFT JOIN negocio n ON n.id = p.negocio_id
        WHERE p.id = $1::uuid
          AND p.activo = true
      `,
      [id],
    );

    return filas[0] ?? null;
  }

  /** POIs por id, activos o inactivos, para otros módulos (BACK-04). */
  async buscarPorIds(ids: string[]): Promise<FilaPoiCatalogo[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.dataSource.query<FilaPoiCatalogo[]>(
      `
        SELECT
          p.id,
          p.nombre,
          p.municipio_id,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          p.costo_promedio,
          p.duracion_visita_min,
          p.horario,
          p.punto_seguro,
          p.activo,
          p.negocio_id,
          c.slug AS categoria_slug
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        WHERE p.id = ANY($1::uuid[])
      `,
      [ids],
    );
  }

  /** `true` solo si TODOS los ids existen y están activos. */
  async contarActivosPorIds(ids: string[]): Promise<number> {
    if (ids.length === 0) {
      return 0;
    }

    const filas = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM poi
        WHERE activo = true
          AND id = ANY($1::uuid[])
      `,
      [ids],
    );

    return filas[0]?.total ?? 0;
  }

  /** Ubicación y categoría de un POI activo (para alternativas). */
  async buscarUbicacion(id: string): Promise<UbicacionPoi | null> {
    const filas = await this.dataSource.query<UbicacionPoi[]>(
      `
        SELECT
          id,
          categoria_id,
          ST_Y(ubicacion) AS lat,
          ST_X(ubicacion) AS lng
        FROM poi
        WHERE id = $1::uuid
          AND activo = true
      `,
      [id],
    );

    return filas[0] ?? null;
  }

  /** Alternativas activas alrededor de un POI, sin incluirlo. */
  async buscarAlternativas(
    poi: UbicacionPoi,
    radioM: number,
    limite: number,
    categoriaId?: number,
  ): Promise<FilaPoiResumen[]> {
    return this.dataSource.query<FilaPoiResumen[]>(
      `
        SELECT
          ${COLUMNAS_RESUMEN},
          ST_Distance(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography
          ) AS distancia_m
        FROM poi p
        JOIN categoria c ON c.id = p.categoria_id
        WHERE p.activo = true
          AND p.id <> $1::uuid
          AND ST_DWithin(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
            $4
          )
          AND ($5::smallint IS NULL OR p.categoria_id = $5)
        ORDER BY distancia_m ASC
        LIMIT $6
      `,
      [poi.id, poi.lng, poi.lat, radioM, categoriaId ?? null, limite],
    );
  }

  /** Única vía de escritura de `destacado` (la usa el listener de eventos). */
  async actualizarDestacadoPorNegocio(
    negocioId: string,
    destacado: boolean,
  ): Promise<number> {
    const filas = await this.dataSource.query<Array<{ id: string }>>(
      `
        UPDATE poi
        SET destacado = $2
        WHERE negocio_id = $1::uuid
        RETURNING id
      `,
      [negocioId, destacado],
    );

    return filas.length;
  }

  /** Persiste la puntuación ponderada calculada por gamificación (BACK-08). */
  async actualizarPuntuacion(
    poiId: string,
    datos: PuntuacionPoiPeticion,
  ): Promise<void> {
    await this.dataSource.query(
      `
        UPDATE poi
        SET calificacion_promedio = $2,
            num_resenas = $3,
            puntuacion_visible = $4
        WHERE id = $1::uuid
      `,
      [
        poiId,
        datos.calificacionPromedio,
        datos.numResenas,
        datos.puntuacionVisible,
      ],
    );
  }
}
