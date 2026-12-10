import { Injectable } from '@nestjs/common';
import type {
  AreaCoberturaGeoJson,
  ClaseServicio,
  ContactoNegocio,
  Horario,
  ModalidadServicio,
  UnidadPrecio,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';

/** Fila completa de `servicio` + `ficha` para la API. */
export interface FilaServicio {
  id: string;
  prestador_id: string;
  lugar_id: string | null;
  nombre: string;
  clase: ClaseServicio;
  modalidad: ModalidadServicio;
  punto_lat: number | null;
  punto_lng: number | null;
  area_geojson: string | null;
  duracion_min: number | null;
  duracion_max: number | null;
  precio: string | null;
  unidad_precio: UnidadPrecio | null;
  capacidad: number | null;
  idiomas: string[];
  incluye: string[];
  requiere_reserva: boolean;
  horario: Horario | null;
  temporada: string | null;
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
  prestador_usuario_id: string;
  lugar_nombre: string | null;
}

export interface DatosNuevoServicio {
  prestadorId: string;
  lugarId: string | null;
  nombre: string;
  clase: ClaseServicio;
  modalidad: ModalidadServicio;
  puntoEncuentro: { lat: number; lng: number } | null;
  areaCobertura: AreaCoberturaGeoJson | null;
  descripcion: string | null;
  categoriaId: number | null;
  destinoId: number | null;
  duracionMin: number | null;
  duracionMax: number | null;
  precio: number | null;
  unidadPrecio: UnidadPrecio | null;
  capacidad: number | null;
  idiomas: string[];
  incluye: string[];
  requiereReserva: boolean;
  horario: Horario | null;
  temporada: string | null;
  estado: 'borrador' | 'publicado' | 'oculto';
  esEjemplo: boolean;
  telefono: string | null;
  whatsapp: string | null;
  sitioWeb: string | null;
  instagram: string | null;
}

export interface CambiosServicio {
  lugarId?: string | null;
  nombre?: string;
  clase?: ClaseServicio;
  modalidad?: ModalidadServicio;
  puntoEncuentro?: { lat: number; lng: number } | null;
  areaCobertura?: AreaCoberturaGeoJson | null;
  descripcion?: string | null;
  categoriaId?: number | null;
  destinoId?: number | null;
  duracionMin?: number | null;
  duracionMax?: number | null;
  precio?: number | null;
  unidadPrecio?: UnidadPrecio | null;
  capacidad?: number | null;
  idiomas?: string[];
  incluye?: string[];
  requiereReserva?: boolean;
  horario?: Horario | null;
  temporada?: string | null;
  estado?: 'borrador' | 'publicado' | 'oculto';
  esEjemplo?: boolean;
  telefono?: string | null;
  whatsapp?: string | null;
  sitioWeb?: string | null;
  instagram?: string | null;
}

export interface FiltrosServicio {
  destinoId?: number;
  categoriaId?: number;
  clase?: ClaseServicio;
  lugarId?: string;
  prestadorId?: string;
  q?: string;
  page: number;
  limit: number;
  /** `null` = anónimo: solo publicados. */
  usuarioId?: string | null;
  esAdmin: boolean;
}

export interface ResultadoServicio {
  filas: FilaServicio[];
  total: number;
}

const SELECT_SERVICIO = `
  SELECT
    s.ficha_id AS id,
    s.prestador_id,
    s.lugar_id,
    s.nombre,
    s.clase,
    s.modalidad,
    ST_Y(s.punto_encuentro) AS punto_lat,
    ST_X(s.punto_encuentro) AS punto_lng,
    ST_AsGeoJSON(s.area_cobertura) AS area_geojson,
    s.duracion_min,
    s.duracion_max,
    s.precio,
    s.unidad_precio,
    s.capacidad,
    s.idiomas,
    s.incluye,
    s.requiere_reserva,
    s.horario,
    s.temporada,
    s.estado,
    s.es_ejemplo,
    s.creado_en,
    s.actualizado_en,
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
    prst.usuario_id AS prestador_usuario_id,
    l.nombre AS lugar_nombre
  FROM servicio s
  JOIN ficha f ON f.id = s.ficha_id
  JOIN prestador prst ON prst.id = s.prestador_id
  LEFT JOIN categoria c ON c.id = f.categoria_id
  LEFT JOIN poi l ON l.id = s.lugar_id
  LEFT JOIN negocio neg ON neg.id = l.negocio_id
`;

/** Acceso a `servicio` y su `ficha`. SQL parametrizado, solo aquí. */
@Injectable()
export class ServicioRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevoServicio): Promise<FilaServicio> {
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
            es_gratis, precio_min, precio_max, unidad_precio,
            duracion_visita_min, duracion_visita_max,
            telefono, whatsapp, sitio_web, instagram,
            estado, es_ejemplo
          )
          VALUES (
            'servicio', $1, $2, $3::smallint, $4::smallint,
            $5, $6, $7, $8,
            $9::smallint, $10::smallint,
            $11, $12, $13, $14,
            $15, $16
          )
          RETURNING id
        `,
        [
          datos.nombre,
          datos.descripcion,
          datos.categoriaId,
          datos.destinoId,
          datos.precio === 0,
          datos.precio,
          datos.precio,
          datos.unidadPrecio,
          datos.duracionMin,
          datos.duracionMax,
          datos.telefono,
          datos.whatsapp,
          datos.sitioWeb,
          datos.instagram,
          estadoFicha,
          datos.esEjemplo,
        ],
      );
      const fichaId = fichas[0].id;

      await manager.query(
        `
          INSERT INTO servicio (
            ficha_id, prestador_id, lugar_id, nombre, clase, modalidad,
            punto_encuentro, area_cobertura,
            duracion_min, duracion_max, precio, unidad_precio, capacidad,
            idiomas, incluye, requiere_reserva, horario, temporada,
            estado, es_ejemplo
          )
          VALUES (
            $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
            CASE WHEN $7::double precision IS NULL THEN NULL
                 ELSE ST_SetSRID(ST_MakePoint($8, $7), 4326) END,
            CASE WHEN $9::jsonb IS NULL THEN NULL
                 ELSE ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON($9::json), 4326)) END,
            $10::smallint, $11::smallint, $12, $13, $14::smallint,
            $15::text[], $16::text[], $17, $18::jsonb, $19,
            $20, $21
          )
        `,
        [
          fichaId,
          datos.prestadorId,
          datos.lugarId,
          datos.nombre,
          datos.clase,
          datos.modalidad,
          datos.puntoEncuentro?.lat ?? null,
          datos.puntoEncuentro?.lng ?? null,
          datos.areaCobertura ? JSON.stringify(datos.areaCobertura) : null,
          datos.duracionMin,
          datos.duracionMax,
          datos.precio,
          datos.unidadPrecio,
          datos.capacidad,
          datos.idiomas,
          datos.incluye,
          datos.requiereReserva,
          datos.horario ? JSON.stringify(datos.horario) : null,
          datos.temporada,
          datos.estado,
          datos.esEjemplo,
        ],
      );

      const filas = await manager.query<FilaServicio[]>(
        `${SELECT_SERVICIO} WHERE s.ficha_id = $1::uuid`,
        [fichaId],
      );
      return filas[0];
    });
  }

  async buscarPorId(id: string): Promise<FilaServicio | null> {
    const filas = await this.dataSource.query<FilaServicio[]>(
      `${SELECT_SERVICIO} WHERE s.ficha_id = $1::uuid`,
      [id],
    );
    return filas[0] ?? null;
  }

  async listar(filtros: FiltrosServicio): Promise<ResultadoServicio> {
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
    if (filtros.clase !== undefined) {
      agregar('s.clase = ?', filtros.clase);
    }
    if (filtros.lugarId !== undefined) {
      agregar('s.lugar_id = ?::uuid', filtros.lugarId);
    }
    if (filtros.prestadorId !== undefined) {
      agregar('s.prestador_id = ?::uuid', filtros.prestadorId);
    }
    if (filtros.q && filtros.q.length > 0) {
      parametros.push(`%${filtros.q}%`);
      condiciones.push(
        `(s.nombre ILIKE $${parametros.length} OR COALESCE(f.descripcion, '') ILIKE $${parametros.length})`,
      );
    }

    if (!filtros.esAdmin) {
      if (filtros.usuarioId) {
        parametros.push(filtros.usuarioId);
        condiciones.push(
          `(s.estado = 'publicado' OR prst.usuario_id = $${parametros.length}::uuid)`,
        );
      } else {
        condiciones.push(`s.estado = 'publicado'`);
      }
    }

    const where =
      condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM servicio s
        JOIN ficha f ON f.id = s.ficha_id
        JOIN prestador prst ON prst.id = s.prestador_id
        ${where}
      `,
      parametros,
    );

    const filas = await this.dataSource.query<FilaServicio[]>(
      `
        ${SELECT_SERVICIO}
        ${where}
        ORDER BY s.creado_en DESC, s.ficha_id DESC
        LIMIT $${parametros.length + 1} OFFSET $${parametros.length + 2}
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  async listarPublicadosPorPrestador(
    prestadorId: string,
  ): Promise<FilaServicio[]> {
    return this.dataSource.query<FilaServicio[]>(
      `
        ${SELECT_SERVICIO}
        WHERE s.prestador_id = $1::uuid
          AND s.estado = 'publicado'
        ORDER BY s.nombre ASC, s.ficha_id ASC
      `,
      [prestadorId],
    );
  }

  async actualizar(
    id: string,
    cambios: CambiosServicio,
  ): Promise<FilaServicio | null> {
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
      if (cambios.nombre !== undefined) {
        agregar((n) => `nombre = $${n}`, cambios.nombre);
      }
      if (cambios.clase !== undefined) {
        agregar((n) => `clase = $${n}`, cambios.clase);
      }
      if (cambios.modalidad !== undefined) {
        agregar((n) => `modalidad = $${n}`, cambios.modalidad);
      }
      if (cambios.puntoEncuentro !== undefined) {
        if (cambios.puntoEncuentro === null) {
          asignaciones.push('punto_encuentro = NULL');
        } else {
          parametros.push(cambios.puntoEncuentro.lat);
          const lat = parametros.length;
          parametros.push(cambios.puntoEncuentro.lng);
          const lng = parametros.length;
          asignaciones.push(
            `punto_encuentro = ST_SetSRID(ST_MakePoint($${lng}, $${lat}), 4326)`,
          );
        }
      }
      if (cambios.areaCobertura !== undefined) {
        if (cambios.areaCobertura === null) {
          asignaciones.push('area_cobertura = NULL');
        } else {
          parametros.push(JSON.stringify(cambios.areaCobertura));
          asignaciones.push(
            `area_cobertura = ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON($${parametros.length}::json), 4326))`,
          );
        }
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
      if (cambios.precio !== undefined) {
        agregar((n) => `precio = $${n}`, cambios.precio);
      }
      if (cambios.unidadPrecio !== undefined) {
        agregar((n) => `unidad_precio = $${n}`, cambios.unidadPrecio);
      }
      if (cambios.capacidad !== undefined) {
        agregar((n) => `capacidad = $${n}::smallint`, cambios.capacidad);
      }
      if (cambios.idiomas !== undefined) {
        agregar((n) => `idiomas = $${n}::text[]`, cambios.idiomas);
      }
      if (cambios.incluye !== undefined) {
        agregar((n) => `incluye = $${n}::text[]`, cambios.incluye);
      }
      if (cambios.requiereReserva !== undefined) {
        agregar((n) => `requiere_reserva = $${n}`, cambios.requiereReserva);
      }
      if (cambios.horario !== undefined) {
        if (cambios.horario === null) {
          asignaciones.push('horario = NULL');
        } else {
          parametros.push(JSON.stringify(cambios.horario));
          asignaciones.push(`horario = $${parametros.length}::jsonb`);
        }
      }
      if (cambios.temporada !== undefined) {
        agregar((n) => `temporada = $${n}`, cambios.temporada);
      }
      if (cambios.estado !== undefined) {
        agregar((n) => `estado = $${n}`, cambios.estado);
      }
      if (cambios.esEjemplo !== undefined) {
        agregar((n) => `es_ejemplo = $${n}`, cambios.esEjemplo);
      }

      if (asignaciones.length > 0) {
        parametros.push(id);
        await manager.query(
          `
            UPDATE servicio
            SET ${asignaciones.join(', ')}
            WHERE ficha_id = $${parametros.length}::uuid
          `,
          parametros,
        );
      }

      await this.actualizarFicha(manager, id, cambios);
      const filas = await manager.query<FilaServicio[]>(
        `${SELECT_SERVICIO} WHERE s.ficha_id = $1::uuid`,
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
    cambios: CambiosServicio,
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
    if (cambios.precio !== undefined) {
      parametros.push(cambios.precio);
      const n = parametros.length;
      asignaciones.push(`precio_min = $${n}`, `precio_max = $${n}`);
      asignaciones.push(`es_gratis = COALESCE(($${n}::numeric = 0), false)`);
    }
    if (cambios.unidadPrecio !== undefined) {
      agregar((n) => `unidad_precio = $${n}`, cambios.unidadPrecio);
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
    if (cambios.telefono !== undefined) {
      agregar((n) => `telefono = $${n}`, cambios.telefono);
    }
    if (cambios.whatsapp !== undefined) {
      agregar((n) => `whatsapp = $${n}`, cambios.whatsapp);
    }
    if (cambios.sitioWeb !== undefined) {
      agregar((n) => `sitio_web = $${n}`, cambios.sitioWeb);
    }
    if (cambios.instagram !== undefined) {
      agregar((n) => `instagram = $${n}`, cambios.instagram);
    }
    if (cambios.esEjemplo !== undefined) {
      agregar((n) => `es_ejemplo = $${n}`, cambios.esEjemplo);
    }
    if (cambios.estado !== undefined) {
      agregar((n) => `estado = $${n}`, cambios.estado);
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
