import { Injectable } from '@nestjs/common';
import type {
  ContactoNegocio,
  DificultadActividad,
  ModoActividad,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';

export interface FilaActividad {
  id: string;
  lugar_id: string | null;
  servicio_id: string | null;
  nombre: string;
  modo: ModoActividad;
  sendero_geojson: string | null;
  dificultad: DificultadActividad | null;
  duracion_min: number | null;
  duracion_max: number | null;
  temporada: string | null;
  requiere_equipo: boolean;
  edad_min: number | null;
  costo: string | null;
  es_recomendacion: boolean;
  estado: 'borrador' | 'publicado' | 'oculto';
  es_ejemplo: boolean;
  creado_en: Date;
  actualizado_en: Date;
  descripcion: string | null;
  categoria_id: number | null;
  destino_id: number | null;
  ficha_telefono: string | null;
  ficha_whatsapp: string | null;
  ficha_sitio_web: string | null;
  ficha_instagram: string | null;
  categoria_slug: string | null;
  negocio_contacto: ContactoNegocio | null;
  prestador_telefono: string | null;
  prestador_whatsapp: string | null;
  prestador_sitio_web: string | null;
  prestador_instagram: string | null;
  prestador_correo_contacto: string | null;
  propietario_usuario_id: string | null;
}

export interface DatosNuevaActividad {
  lugarId: string | null;
  servicioId: string | null;
  nombre: string;
  modo: ModoActividad;
  sendero: { type: 'LineString'; coordinates: number[][] } | null;
  dificultad: DificultadActividad | null;
  descripcion: string | null;
  categoriaId: number | null;
  destinoId: number | null;
  duracionMin: number | null;
  duracionMax: number | null;
  temporada: string | null;
  requiereEquipo: boolean;
  edadMin: number | null;
  costo: number | null;
  esRecomendacion: boolean;
  estado: 'borrador' | 'publicado' | 'oculto';
  esEjemplo: boolean;
}

export interface CambiosActividad {
  lugarId?: string | null;
  servicioId?: string | null;
  nombre?: string;
  modo?: ModoActividad;
  sendero?: { type: 'LineString'; coordinates: number[][] } | null;
  dificultad?: DificultadActividad | null;
  descripcion?: string | null;
  categoriaId?: number | null;
  destinoId?: number | null;
  duracionMin?: number | null;
  duracionMax?: number | null;
  temporada?: string | null;
  requiereEquipo?: boolean;
  edadMin?: number | null;
  costo?: number | null;
  esRecomendacion?: boolean;
  estado?: 'borrador' | 'publicado' | 'oculto';
  esEjemplo?: boolean;
}

export interface FiltrosActividad {
  destinoId?: number;
  categoriaId?: number;
  modo?: ModoActividad;
  lugarId?: string;
  q?: string;
  page: number;
  limit: number;
  usuarioId?: string | null;
  esAdmin: boolean;
}

export interface ResultadoActividad {
  filas: FilaActividad[];
  total: number;
}

const SELECT_ACTIVIDAD = `
  SELECT
    a.ficha_id AS id,
    a.lugar_id,
    a.servicio_id,
    a.nombre,
    a.modo,
    ST_AsGeoJSON(a.sendero) AS sendero_geojson,
    a.dificultad,
    a.duracion_min,
    a.duracion_max,
    a.temporada,
    a.requiere_equipo,
    a.edad_min,
    a.costo,
    a.es_recomendacion,
    a.estado,
    f.es_ejemplo,
    a.creado_en,
    a.actualizado_en,
    f.descripcion,
    f.categoria_id,
    f.destino_id,
    f.telefono AS ficha_telefono,
    f.whatsapp AS ficha_whatsapp,
    f.sitio_web AS ficha_sitio_web,
    f.instagram AS ficha_instagram,
    c.slug AS categoria_slug,
    neg.contacto AS negocio_contacto,
    prst.telefono AS prestador_telefono,
    prst.whatsapp AS prestador_whatsapp,
    prst.sitio_web AS prestador_sitio_web,
    prst.instagram AS prestador_instagram,
    prst.correo_contacto AS prestador_correo_contacto,
    COALESCE(neg.propietario_id, prst.usuario_id) AS propietario_usuario_id
  FROM actividad a
  JOIN ficha f ON f.id = a.ficha_id
  LEFT JOIN categoria c ON c.id = f.categoria_id
  LEFT JOIN poi l ON l.id = a.lugar_id
  LEFT JOIN negocio neg ON neg.id = l.negocio_id
  LEFT JOIN LATERAL (
    SELECT p.*
    FROM prestador p
    WHERE p.id = COALESCE(
      (SELECT s.prestador_id FROM servicio s WHERE s.ficha_id = a.servicio_id),
      (SELECT n.prestador_id
       FROM poi po
       JOIN negocio n ON n.id = po.negocio_id
       WHERE po.id = a.lugar_id)
    )
  ) prst ON true
`;

/** Acceso a `actividad` y su `ficha`. SQL parametrizado, solo aquí. */
@Injectable()
export class ActividadRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevaActividad): Promise<FilaActividad> {
    return this.dataSource.transaction(async (manager) => {
      const estadoFicha =
        datos.estado === 'borrador'
          ? 'borrador'
          : datos.estado === 'oculto'
            ? 'oculto'
            : 'publicado';

      const fichas = await manager.query<Array<{ id: string }>>(
        `
          INSERT INTO ficha (
            tipo, nombre, descripcion, categoria_id, destino_id,
            es_gratis, precio_min, precio_max,
            duracion_visita_min, duracion_visita_max, estado, es_ejemplo
          )
          VALUES (
            'actividad', $1, $2, $3::smallint, $4::smallint,
            $5, $6, $6,
            $7::smallint, $8::smallint, $9, $10
          )
          RETURNING id
        `,
        [
          datos.nombre,
          datos.descripcion,
          datos.categoriaId,
          datos.destinoId,
          datos.costo === 0,
          datos.costo,
          datos.duracionMin,
          datos.duracionMax,
          estadoFicha,
          datos.esEjemplo,
        ],
      );
      const fichaId = fichas[0].id;

      await manager.query(
        `
          INSERT INTO actividad (
            ficha_id, lugar_id, servicio_id, nombre, modo, sendero,
            dificultad, duracion_min, duracion_max, temporada,
            requiere_equipo, edad_min, costo, es_recomendacion,
            estado
          )
          VALUES (
            $1::uuid, $2::uuid, $3::uuid, $4, $5,
            CASE WHEN $6::jsonb IS NULL THEN NULL
                 ELSE ST_SetSRID(ST_GeomFromGeoJSON($6::json), 4326) END,
            $7, $8::smallint, $9::smallint, $10,
            $11, $12::smallint, $13, $14,
            $15
          )
        `,
        [
          fichaId,
          datos.lugarId,
          datos.servicioId,
          datos.nombre,
          datos.modo,
          datos.sendero ? JSON.stringify(datos.sendero) : null,
          datos.dificultad,
          datos.duracionMin,
          datos.duracionMax,
          datos.temporada,
          datos.requiereEquipo,
          datos.edadMin,
          datos.costo,
          datos.esRecomendacion,
          datos.estado,
        ],
      );

      const filas = await manager.query<FilaActividad[]>(
        `${SELECT_ACTIVIDAD} WHERE a.ficha_id = $1::uuid`,
        [fichaId],
      );
      return filas[0];
    });
  }

  async buscarPorId(id: string): Promise<FilaActividad | null> {
    const filas = await this.dataSource.query<FilaActividad[]>(
      `${SELECT_ACTIVIDAD} WHERE a.ficha_id = $1::uuid`,
      [id],
    );
    return filas[0] ?? null;
  }

  async listar(filtros: FiltrosActividad): Promise<ResultadoActividad> {
    const condiciones: string[] = [];
    const parametros: unknown[] = [];

    const agregar = (sql: string, valor: unknown): void => {
      parametros.push(valor);
      condiciones.push(sql.replace('?', `$${parametros.length}`));
    };

    if (filtros.destinoId !== undefined) {
      agregar('f.destino_id = ?::smallint', filtros.destinoId);
    }
    if (filtros.categoriaId !== undefined) {
      agregar('f.categoria_id = ?::smallint', filtros.categoriaId);
    }
    if (filtros.modo !== undefined) {
      agregar('a.modo = ?', filtros.modo);
    }
    if (filtros.lugarId !== undefined) {
      agregar('a.lugar_id = ?::uuid', filtros.lugarId);
    }
    if (filtros.q && filtros.q.length > 0) {
      parametros.push(`%${filtros.q}%`);
      condiciones.push(
        `(a.nombre ILIKE $${parametros.length} OR COALESCE(f.descripcion, '') ILIKE $${parametros.length})`,
      );
    }

    if (!filtros.esAdmin) {
      if (filtros.usuarioId) {
        parametros.push(filtros.usuarioId);
        condiciones.push(
          `(a.estado = 'publicado' OR COALESCE(neg.propietario_id, prst.usuario_id) = $${parametros.length}::uuid)`,
        );
      } else {
        condiciones.push(`a.estado = 'publicado'`);
      }
    }

    const where =
      condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM actividad a
        JOIN ficha f ON f.id = a.ficha_id
        LEFT JOIN poi l ON l.id = a.lugar_id
        LEFT JOIN negocio neg ON neg.id = l.negocio_id
        LEFT JOIN LATERAL (
          SELECT p.*
          FROM prestador p
          WHERE p.id = COALESCE(
            (SELECT s.prestador_id FROM servicio s WHERE s.ficha_id = a.servicio_id),
            (SELECT n.prestador_id
             FROM poi po
             JOIN negocio n ON n.id = po.negocio_id
             WHERE po.id = a.lugar_id)
          )
        ) prst ON true
        ${where}
      `,
      parametros,
    );

    const filas = await this.dataSource.query<FilaActividad[]>(
      `
        ${SELECT_ACTIVIDAD}
        ${where}
        ORDER BY a.creado_en DESC, a.ficha_id DESC
        LIMIT $${parametros.length + 1} OFFSET $${parametros.length + 2}
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  async actualizar(
    id: string,
    cambios: CambiosActividad,
  ): Promise<FilaActividad | null> {
    return this.dataSource.transaction(async (manager) => {
      const asignaciones: string[] = [];
      const parametros: unknown[] = [];

      const agregar = (sql: (n: number) => string, valor: unknown): void => {
        parametros.push(valor);
        asignaciones.push(sql(parametros.length));
      };

      if (cambios.lugarId !== undefined) {
        agregar((n) => `lugar_id = $${n}::uuid`, cambios.lugarId);
      }
      if (cambios.servicioId !== undefined) {
        agregar((n) => `servicio_id = $${n}::uuid`, cambios.servicioId);
      }
      if (cambios.nombre !== undefined) {
        agregar((n) => `nombre = $${n}`, cambios.nombre);
      }
      if (cambios.modo !== undefined) {
        agregar((n) => `modo = $${n}`, cambios.modo);
      }
      if (cambios.sendero !== undefined) {
        if (cambios.sendero === null) {
          asignaciones.push('sendero = NULL');
        } else {
          parametros.push(JSON.stringify(cambios.sendero));
          asignaciones.push(
            `sendero = ST_SetSRID(ST_GeomFromGeoJSON($${parametros.length}::json), 4326)`,
          );
        }
      }
      if (cambios.dificultad !== undefined) {
        agregar((n) => `dificultad = $${n}`, cambios.dificultad);
      }
      if (cambios.duracionMin !== undefined) {
        agregar(
          (n) => `duracion_min = $${n}::smallint`,
          cambios.duracionMin,
        );
      }
      if (cambios.duracionMax !== undefined) {
        agregar(
          (n) => `duracion_max = $${n}::smallint`,
          cambios.duracionMax,
        );
      }
      if (cambios.temporada !== undefined) {
        agregar((n) => `temporada = $${n}`, cambios.temporada);
      }
      if (cambios.requiereEquipo !== undefined) {
        agregar((n) => `requiere_equipo = $${n}`, cambios.requiereEquipo);
      }
      if (cambios.edadMin !== undefined) {
        agregar((n) => `edad_min = $${n}::smallint`, cambios.edadMin);
      }
      if (cambios.costo !== undefined) {
        agregar((n) => `costo = $${n}`, cambios.costo);
      }
      if (cambios.esRecomendacion !== undefined) {
        agregar((n) => `es_recomendacion = $${n}`, cambios.esRecomendacion);
      }
      if (cambios.estado !== undefined) {
        agregar((n) => `estado = $${n}`, cambios.estado);
      }

      if (asignaciones.length > 0) {
        parametros.push(id);
        await manager.query(
          `
            UPDATE actividad
            SET ${asignaciones.join(', ')}
            WHERE ficha_id = $${parametros.length}::uuid
          `,
          parametros,
        );
      }

      await this.actualizarFicha(manager, id, cambios);
      const filas = await manager.query<FilaActividad[]>(
        `${SELECT_ACTIVIDAD} WHERE a.ficha_id = $1::uuid`,
        [id],
      );
      return filas[0] ?? null;
    });
  }

  private async actualizarFicha(
    manager: {
      query<T = unknown>(sql: string, parametros?: unknown[]): Promise<T>;
    },
    id: string,
    cambios: CambiosActividad,
  ): Promise<void> {
    const asignaciones: string[] = [];
    const parametros: unknown[] = [];

    const agregar = (sql: (n: number) => string, valor: unknown): void => {
      parametros.push(valor);
      asignaciones.push(sql(parametros.length));
    };

    if (cambios.nombre !== undefined) {
      agregar((n) => `nombre = $${n}`, cambios.nombre);
    }
    if (cambios.descripcion !== undefined) {
      agregar((n) => `descripcion = $${n}`, cambios.descripcion);
    }
    if (cambios.categoriaId !== undefined) {
      agregar((n) => `categoria_id = $${n}::smallint`, cambios.categoriaId);
    }
    if (cambios.destinoId !== undefined) {
      agregar((n) => `destino_id = $${n}::smallint`, cambios.destinoId);
    }
    if (cambios.duracionMin !== undefined) {
      agregar(
        (n) => `duracion_visita_min = $${n}::smallint`,
        cambios.duracionMin,
      );
    }
    if (cambios.duracionMax !== undefined) {
      agregar(
        (n) => `duracion_visita_max = $${n}::smallint`,
        cambios.duracionMax,
      );
    }
    if (cambios.costo !== undefined) {
      parametros.push(cambios.costo);
      const n = parametros.length;
      asignaciones.push(`precio_min = $${n}`, `precio_max = $${n}`);
      asignaciones.push(`es_gratis = COALESCE(($${n}::numeric = 0), false)`);
    }
    if (cambios.estado !== undefined) {
      agregar((n) => `estado = $${n}`, cambios.estado);
    }
    if (cambios.esEjemplo !== undefined) {
      agregar((n) => `es_ejemplo = $${n}`, cambios.esEjemplo);
    }

    if (asignaciones.length === 0) {
      return;
    }

    parametros.push(id);
    await manager.query(
      `
        UPDATE ficha
        SET ${asignaciones.join(', ')}
        WHERE id = $${parametros.length}::uuid
      `,
      parametros,
    );
  }
}
