import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  ContactoPoi,
  Horario,
  PuntuacionPoiPeticion,
  TipoGastoCategoria,
} from '@trekko/contracts';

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
  destino_id: number;
  es_ejemplo: boolean;
  lat: number;
  lng: number;
  costo_promedio: string;
  destacado: boolean;
  puntuacion_visible: string | null;
  num_resenas: number;
  imagen_url: string | null;
  telefono: string | null;
  whatsapp: string | null;
  sitio_web: string | null;
  /** Ya no se proyecta; se conserva para compatibilidad de tipos. */
  contacto?: ContactoPoi;
  negocio_contacto: ContactoPoi | null;
  horario: Horario;
  distancia_m?: number;
}

/** Proyección de E-10: añade baja lógica y marca de actualización. */
export interface FilaPoiDelta extends FilaPoiResumen {
  activo: boolean;
  actualizado_en: Date;
  duracion_visita_min: number;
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
  categoria_id: number;
  categoria_slug: string;
  tipo_gasto: TipoGastoCategoria;
  municipio_id: number;
  lat: number;
  lng: number;
  costo_promedio: string;
  duracion_visita_min: number;
  horario: Horario;
  punto_seguro: boolean;
  puntuacion_visible: string | null;
  activo: boolean;
  negocio_id: string | null;
}

export interface ResultadoListado {
  filas: FilaPoiDelta[];
  total: number;
}

/** Proyección del panel interno de POIs (A-02). */
export interface FilaPoiAdmin {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  categoria_slug: string;
  categoria_nombre: string;
  municipio_id: number;
  destino_id: number;
  es_ejemplo: boolean;
  lat: number;
  lng: number;
  costo_promedio: string;
  duracion_visita_min: number;
  horario: Horario;
  contacto: ContactoPoi | null;
  direccion: string | null;
  negocio_id: string | null;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface FiltrosPoiAdmin {
  page: number;
  limit: number;
  activo?: boolean;
  esEjemplo?: boolean;
  destinoId?: number;
  q?: string;
}

export interface ResultadoPoiAdmin {
  filas: FilaPoiAdmin[];
  total: number;
}

/** Datos ya validados para un alta o una importación de POI. */
export interface DatosPoiAdmin {
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  municipioId: number;
  destinoId?: number;
  lat: number;
  lng: number;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  contacto: ContactoPoi;
  direccion: string | null;
  negocioId: string | null;
}

/** Cambios parciales de A-02. */
export interface CambiosPoiAdmin {
  nombre?: string;
  descripcion?: string;
  categoriaId?: number;
  municipioId?: number;
  lat?: number;
  lng?: number;
  costoPromedio?: number;
  duracionVisitaMin?: number;
  horario?: Horario;
  contacto?: ContactoPoi;
  direccion?: string;
  negocioId?: string;
  activo?: boolean;
}

interface UbicacionPoi {
  id: string;
  categoria_id: number;
  lat: number;
  lng: number;
}

/**
 * Selección común de columnas para listados (sin datos de usuario).
 *
 * OLA-4-B1: lee del modelo final (`ficha` para el supertipo, `poi_horario` y
 * `media` mediante las funciones de lectura). No lee `poi.horario`,
 * `poi.fotos` ni `poi.contacto` JSON.
 */
const COLUMNAS_RESUMEN = `
  p.id,
  f.nombre,
  p.municipio_id,
  f.destino_id,
  f.es_ejemplo,
  ST_Y(p.ubicacion) AS lat,
  ST_X(p.ubicacion) AS lng,
  f.costo_estimado AS costo_promedio,
  p.destacado,
  f.calificacion_ponderada AS puntuacion_visible,
  f.num_resenas,
  imagen_de_lugar(p.id) AS imagen_url,
  f.telefono,
  f.whatsapp,
  f.sitio_web,
  n.contacto AS negocio_contacto,
  horario_de_lugar(p.id) AS horario,
  c.id AS categoria_id,
  c.slug AS categoria_slug,
  c.nombre AS categoria_nombre
`;

/** Join obligatorio con el supertipo `ficha` para las lecturas del modelo final. */
const JOIN_FICHA = 'JOIN ficha f ON f.id = p.ficha_id';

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
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        LEFT JOIN negocio n ON n.id = p.negocio_id
        WHERE p.activo = true
          AND ST_DWithin(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
            $3
          )
          AND ($4::text[] IS NULL OR c.slug = ANY($4))
          AND ($5::numeric IS NULL OR f.costo_estimado <= $5)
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
      condiciones.push(`f.costo_estimado <= $${parametros.length}::numeric`);
    }

    if (filtros.q && filtros.q.length > 0) {
      parametros.push(`%${filtros.q}%`);
      condiciones.push(
        `(f.nombre ILIKE $${parametros.length} OR f.descripcion ILIKE $${parametros.length})`,
      );
    }

    const where = `WHERE ${condiciones.join(' AND ')}`;
    const orden = filtros.actualizadoDesde
      ? 'ORDER BY f.actualizado_en ASC, p.id ASC'
      : 'ORDER BY p.destacado DESC, f.nombre ASC';

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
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
          f.actualizado_en AS actualizado_en,
          f.duracion_visita_min
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        LEFT JOIN negocio n ON n.id = p.negocio_id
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
          f.descripcion,
          p.direccion,
          fotos_de_lugar(p.id) AS fotos,
          f.duracion_visita_min,
          p.punto_seguro,
          n.id AS negocio_id,
          n.nombre AS negocio_nombre,
          n.verificado AS negocio_verificado
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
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
          f.nombre,
          p.municipio_id,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          f.costo_estimado AS costo_promedio,
          f.duracion_visita_min,
          horario_de_lugar(p.id) AS horario,
          p.punto_seguro,
          f.calificacion_ponderada AS puntuacion_visible,
          p.activo,
          p.negocio_id,
          c.id AS categoria_id,
          c.slug AS categoria_slug,
          c.tipo_gasto
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        WHERE p.id = ANY($1::uuid[])
      `,
      [ids],
    );
  }

  /**
   * Candidatos para el generador de itinerarios (BACK-04): solo activos de un
   * municipio, opcionalmente acotados a intereses (slugs). El filtro por día y
   * el aviso `POI_CERRADO_OMITIDO` viven en `itinerario-core`, que es la única
   * fuente del algoritmo (decisión BACK04-05).
   */
  async buscarCandidatosItinerario(
    municipioId: number,
    categoriaSlugs?: string[],
  ): Promise<FilaPoiCatalogo[]> {
    return this.dataSource.query<FilaPoiCatalogo[]>(
      `
        SELECT
          p.id,
          f.nombre,
          p.municipio_id,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          f.costo_estimado AS costo_promedio,
          f.duracion_visita_min,
          horario_de_lugar(p.id) AS horario,
          p.punto_seguro,
          f.calificacion_ponderada AS puntuacion_visible,
          p.activo,
          p.negocio_id,
          c.id AS categoria_id,
          c.slug AS categoria_slug,
          c.tipo_gasto
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        WHERE p.activo = true
          AND p.municipio_id = $1::smallint
          AND ($2::text[] IS NULL OR c.slug = ANY($2))
        ORDER BY p.id ASC
      `,
      [
        municipioId,
        categoriaSlugs && categoriaSlugs.length > 0 ? categoriaSlugs : null,
      ],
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
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        LEFT JOIN negocio n ON n.id = p.negocio_id
        WHERE p.activo = true
          AND p.id <> $1::uuid
          AND ST_DWithin(
            p.ubicacion::geography,
            ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
            $4
          )
          AND ($5::smallint IS NULL OR f.categoria_id = $5)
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
    // TypeORM devuelve `[filas, afectadas]` en UPDATE … RETURNING.
    const [filas] = await this.dataSource.query<[Array<{ id: string }>, number]>(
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

  // ---------------------------------------------------------------------
  // A-02: POIs administrables desde el panel interno (BACK-05)
  // ---------------------------------------------------------------------

  /** Alta desde el panel. `destacado` queda siempre en false. */
  async insertarAdmin(datos: DatosPoiAdmin): Promise<FilaPoiAdmin> {
    const filas = await this.dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id, ubicacion,
          destino_id, es_ejemplo, telefono, whatsapp, sitio_web,
          direccion, costo_promedio, duracion_visita_min, horario, contacto,
          negocio_id, activo
        )
        VALUES (
          $1, $2, $3::smallint, $4::smallint,
          ST_SetSRID(ST_MakePoint($6, $5), 4326),
          COALESCE($13::smallint, (SELECT id FROM destino WHERE municipio_id = $4::smallint)),
          false, $14, $15, $16,
          $7, $8, $9::smallint, $10::jsonb, $11::jsonb, $12::uuid, true
        )
        RETURNING id
      `,
      [
        datos.nombre,
        datos.descripcion,
        datos.categoriaId,
        datos.municipioId,
        datos.lat,
        datos.lng,
        datos.direccion,
        datos.costoPromedio,
        datos.duracionVisitaMin,
        JSON.stringify(datos.horario),
        JSON.stringify(datos.contacto),
        datos.negocioId,
        datos.destinoId ?? null,
        datos.contacto.telefono ?? null,
        datos.contacto.whatsapp ?? null,
        datos.contacto.sitioWeb ?? null,
      ],
    );

    return (await this.buscarAdminPorId(filas[0].id)) as FilaPoiAdmin;
  }

  async listarAdmin(filtros: FiltrosPoiAdmin): Promise<ResultadoPoiAdmin> {
    const parametros: unknown[] = [
      filtros.activo ?? null,
      filtros.q ?? null,
      filtros.esEjemplo ?? null,
      filtros.destinoId ?? null,
    ];
    const where = `
      WHERE ($1::boolean IS NULL OR p.activo = $1)
        AND (
          $2::text IS NULL
          OR f.nombre ILIKE '%' || $2 || '%'
          OR c.nombre ILIKE '%' || $2 || '%'
          OR m.nombre ILIKE '%' || $2 || '%'
        )
        AND ($3::boolean IS NULL OR f.es_ejemplo = $3)
        AND ($4::smallint IS NULL OR f.destino_id = $4)
    `;

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        JOIN municipio m ON m.id = p.municipio_id
        ${where}
      `,
      parametros,
    );

    const filas = await this.dataSource.query<FilaPoiAdmin[]>(
      `
        SELECT
          p.id, f.nombre, f.descripcion,
          p.municipio_id,
          f.destino_id,
          f.es_ejemplo,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          f.costo_estimado AS costo_promedio,
          f.duracion_visita_min,
          horario_de_lugar(p.id) AS horario,
          jsonb_strip_nulls(jsonb_build_object(
            'telefono', f.telefono,
            'whatsapp', f.whatsapp,
            'sitioWeb', f.sitio_web
          )) AS contacto,
          p.direccion,
          p.negocio_id,
          p.activo,
          f.creado_en AS created_at,
          f.actualizado_en AS updated_at,
          c.id AS categoria_id,
          c.slug AS categoria_slug,
          c.nombre AS categoria_nombre
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        JOIN municipio m ON m.id = p.municipio_id
        ${where}
        ORDER BY f.creado_en DESC, p.id DESC
        LIMIT $5 OFFSET $6
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  /** Ficha completa para el panel; incluye POIs inactivos. */
  async buscarAdminPorId(id: string): Promise<FilaPoiAdmin | null> {
    const filas = await this.dataSource.query<FilaPoiAdmin[]>(
      `
        SELECT
          p.id, f.nombre, f.descripcion,
          p.municipio_id,
          f.destino_id,
          f.es_ejemplo,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          f.costo_estimado AS costo_promedio,
          f.duracion_visita_min,
          horario_de_lugar(p.id) AS horario,
          jsonb_strip_nulls(jsonb_build_object(
            'telefono', f.telefono,
            'whatsapp', f.whatsapp,
            'sitioWeb', f.sitio_web
          )) AS contacto,
          p.direccion,
          p.negocio_id,
          p.activo,
          f.creado_en AS created_at,
          f.actualizado_en AS updated_at,
          c.id AS categoria_id,
          c.slug AS categoria_slug,
          c.nombre AS categoria_nombre
        FROM poi p
        ${JOIN_FICHA}
        JOIN categoria c ON c.id = f.categoria_id
        WHERE p.id = $1::uuid
      `,
      [id],
    );
    return filas[0] ?? null;
  }

  /** Actualización parcial de A-02; devuelve `null` si el POI no existe. */
  async actualizarAdmin(
    id: string,
    cambios: CambiosPoiAdmin,
  ): Promise<FilaPoiAdmin | null> {
    const asignaciones: string[] = [];
    const parametros: unknown[] = [];

    if (cambios.nombre !== undefined) {
      parametros.push(cambios.nombre);
      asignaciones.push(`nombre = $${parametros.length}`);
    }
    if (cambios.descripcion !== undefined) {
      parametros.push(cambios.descripcion);
      asignaciones.push(`descripcion = $${parametros.length}`);
    }
    if (cambios.categoriaId !== undefined) {
      parametros.push(cambios.categoriaId);
      asignaciones.push(`categoria_id = $${parametros.length}::smallint`);
    }
    if (cambios.municipioId !== undefined) {
      parametros.push(cambios.municipioId);
      asignaciones.push(`municipio_id = $${parametros.length}::smallint`);
      asignaciones.push(
        `destino_id = (SELECT id FROM destino WHERE municipio_id = $${parametros.length}::smallint ORDER BY id LIMIT 1)`,
      );
    }
    if (cambios.lat !== undefined && cambios.lng !== undefined) {
      parametros.push(cambios.lat);
      const indiceLat = parametros.length;
      parametros.push(cambios.lng);
      const indiceLng = parametros.length;
      asignaciones.push(
        `ubicacion = ST_SetSRID(ST_MakePoint($${indiceLng}, $${indiceLat}), 4326)`,
      );
    }
    if (cambios.costoPromedio !== undefined) {
      parametros.push(cambios.costoPromedio);
      asignaciones.push(`costo_promedio = $${parametros.length}`);
    }
    if (cambios.duracionVisitaMin !== undefined) {
      parametros.push(cambios.duracionVisitaMin);
      asignaciones.push(
        `duracion_visita_min = $${parametros.length}::smallint`,
      );
    }
    if (cambios.horario !== undefined) {
      parametros.push(JSON.stringify(cambios.horario));
      asignaciones.push(`horario = $${parametros.length}::jsonb`);
    }
    if (cambios.contacto !== undefined) {
      parametros.push(JSON.stringify(cambios.contacto));
      const indice = parametros.length;
      asignaciones.push(`contacto = $${indice}::jsonb`);
      asignaciones.push(`telefono = ($${indice}::jsonb)->>'telefono'`);
      asignaciones.push(`whatsapp = ($${indice}::jsonb)->>'whatsapp'`);
      asignaciones.push(`sitio_web = ($${indice}::jsonb)->>'sitioWeb'`);
    }
    if (cambios.direccion !== undefined) {
      parametros.push(cambios.direccion);
      asignaciones.push(`direccion = $${parametros.length}`);
    }
    if (cambios.negocioId !== undefined) {
      parametros.push(cambios.negocioId);
      asignaciones.push(`negocio_id = $${parametros.length}::uuid`);
    }
    if (cambios.activo !== undefined) {
      parametros.push(cambios.activo);
      asignaciones.push(`activo = $${parametros.length}`);
    }

    if (asignaciones.length === 0) {
      return this.buscarAdminPorId(id);
    }

    parametros.push(id);
    // TypeORM devuelve `[filas, afectadas]` en UPDATE … RETURNING.
    const [filas] = await this.dataSource.query<[Array<{ id: string }>, number]>(
      `
        UPDATE poi
        SET ${asignaciones.join(', ')}
        WHERE id = $${parametros.length}::uuid
        RETURNING id
      `,
      parametros,
    );

    if (filas.length === 0) {
      return null;
    }
    return this.buscarAdminPorId(id);
  }

  /** Baja lógica: `activo = false` (nunca DELETE físico). */
  async darDeBaja(id: string): Promise<FilaPoiAdmin | null> {
    const [filas] = await this.dataSource.query<[Array<{ id: string }>, number]>(
      `
        UPDATE poi
        SET activo = false
        WHERE id = $1::uuid
        RETURNING id
      `,
      [id],
    );

    if (filas.length === 0) {
      return null;
    }
    return this.buscarAdminPorId(id);
  }

  /** Ids de negocios que existen (validación de `negocio_id` en A-02). */
  async negociosExistentes(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) {
      return new Set();
    }

    const filas = await this.dataSource.query<Array<{ id: string }>>(
      'SELECT id FROM negocio WHERE id = ANY($1::uuid[])',
      [[...new Set(ids)]],
    );
    return new Set(filas.map((fila) => fila.id));
  }

  /**
   * Importación CSV idempotente por `(nombre, municipio, ubicación)`.
   * Todo el lote se inserta en UNA transacción (BACK-05 t3); las filas que ya
   * existían se cuentan como `existentes` y no se duplican.
   */
  async insertarLoteIdempotente(
    filas: DatosPoiAdmin[],
  ): Promise<{ insertados: number; existentes: number }> {
    return this.dataSource.transaction(async (manager) => {
      let insertados = 0;
      let existentes = 0;

      for (const datos of filas) {
        const insertadas = await manager.query<Array<{ id: string }>>(
          `
            INSERT INTO poi (
              nombre, descripcion, categoria_id, municipio_id, ubicacion,
              destino_id, es_ejemplo, telefono, whatsapp, sitio_web,
              direccion, costo_promedio, duracion_visita_min, horario, contacto,
              negocio_id, activo
            )
            SELECT
              $1::varchar, $2::text, $3::smallint, $4::smallint,
              ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326),
              COALESCE($13::smallint, (SELECT id FROM destino WHERE municipio_id = $4::smallint)),
              false, $14::text, $15::text, $16::text,
              $7::text, $8::numeric, $9::smallint, $10::jsonb, $11::jsonb,
              $12::uuid, true
            WHERE NOT EXISTS (
              SELECT 1 FROM poi
              WHERE nombre = $1::varchar
                AND municipio_id = $4::smallint
                AND ST_Equals(
                  ubicacion,
                  ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326)
                )
            )
            RETURNING id
          `,
          [
            datos.nombre,
            datos.descripcion,
            datos.categoriaId,
            datos.municipioId,
            datos.lat,
            datos.lng,
            datos.direccion,
            datos.costoPromedio,
            datos.duracionVisitaMin,
            JSON.stringify(datos.horario),
            JSON.stringify(datos.contacto),
            datos.negocioId,
            datos.destinoId ?? null,
            datos.contacto.telefono ?? null,
            datos.contacto.whatsapp ?? null,
            datos.contacto.sitioWeb ?? null,
          ],
        );

        if (insertadas.length > 0) {
          insertados += 1;
        } else {
          existentes += 1;
        }
      }

      return { insertados, existentes };
    });
  }
}
