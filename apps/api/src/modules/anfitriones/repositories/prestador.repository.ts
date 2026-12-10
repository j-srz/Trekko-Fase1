import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EstadoPrestador, TipoPrestador } from '../entities/prestador.entity';

/** Fila cruda de `prestador` (snake_case, tal como la devuelve PostgreSQL). */
export interface FilaPrestador {
  id: string;
  usuario_id: string | null;
  tipo: TipoPrestador;
  nombre: string;
  descripcion: string | null;
  telefono: string | null;
  whatsapp: string | null;
  correo_contacto: string | null;
  sitio_web: string | null;
  instagram: string | null;
  idiomas: string[];
  verificado: boolean;
  estado: EstadoPrestador;
  creado_en: Date;
  actualizado_en: Date;
}

/** Datos para dar de alta un prestador. */
export interface DatosNuevoPrestador {
  usuarioId: string | null;
  tipo: TipoPrestador;
  nombre: string;
  descripcion?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  correoContacto?: string | null;
  sitioWeb?: string | null;
  instagram?: string | null;
  idiomas?: string[];
  verificado?: boolean;
  estado?: EstadoPrestador;
}

/** Cambios parciales; `null` limpia el campo. */
export interface CambiosPrestador {
  usuarioId?: string | null;
  tipo?: TipoPrestador;
  nombre?: string;
  descripcion?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  correoContacto?: string | null;
  sitioWeb?: string | null;
  instagram?: string | null;
  idiomas?: string[];
  verificado?: boolean;
  estado?: EstadoPrestador;
}

/** Filtros del panel interno (`GET /admin/prestadores`). */
export interface FiltrosPrestadorAdmin {
  page: number;
  limit: number;
  q?: string;
  estado?: EstadoPrestador;
  verificado?: boolean;
}

export interface ResultadoPrestadorAdmin {
  filas: FilaPrestador[];
  total: number;
}

/**
 * ÚNICO acceso a la tabla `prestador` (01 §2.2 R3). Todo el SQL es
 * parametrizado. La existencia de `usuario_id` se valida en el servicio.
 */
@Injectable()
export class PrestadorRepository {
  constructor(private readonly dataSource: DataSource) {}

  async crear(datos: DatosNuevoPrestador): Promise<FilaPrestador> {
    const filas = await this.dataSource.query<FilaPrestador[]>(
      `
        INSERT INTO prestador (
          usuario_id, tipo, nombre, descripcion, telefono, whatsapp,
          correo_contacto, sitio_web, instagram, idiomas, verificado, estado
        )
        VALUES (
          $1::uuid, $2, $3, $4, $5, $6,
          $7, $8, $9, $10::text[], $11, $12
        )
        RETURNING *
      `,
      [
        datos.usuarioId,
        datos.tipo,
        datos.nombre,
        datos.descripcion ?? null,
        datos.telefono ?? null,
        datos.whatsapp ?? null,
        datos.correoContacto ?? null,
        datos.sitioWeb ?? null,
        datos.instagram ?? null,
        datos.idiomas ?? [],
        datos.verificado ?? false,
        datos.estado ?? 'activo',
      ],
    );

    return filas[0];
  }

  async buscarPorId(id: string): Promise<FilaPrestador | null> {
    const filas = await this.dataSource.query<FilaPrestador[]>(
      'SELECT * FROM prestador WHERE id = $1::uuid',
      [id],
    );
    return filas[0] ?? null;
  }

  /** Prestador activo más reciente vinculado a una cuenta. */
  async buscarPorUsuario(usuarioId: string): Promise<FilaPrestador | null> {
    const filas = await this.dataSource.query<FilaPrestador[]>(
      `
        SELECT * FROM prestador
        WHERE usuario_id = $1::uuid
        ORDER BY creado_en DESC, id DESC
        LIMIT 1
      `,
      [usuarioId],
    );
    return filas[0] ?? null;
  }

  /** Listado paginado del panel interno (OLA-2-B5). */
  async listarAdmin(
    filtros: FiltrosPrestadorAdmin,
  ): Promise<ResultadoPrestadorAdmin> {
    const parametros: unknown[] = [
      filtros.q ?? null,
      filtros.estado ?? null,
      filtros.verificado ?? null,
    ];
    const where = `
      WHERE (
        $1::text IS NULL
        OR nombre ILIKE '%' || $1 || '%'
        OR descripcion ILIKE '%' || $1 || '%'
      )
        AND ($2::text IS NULL OR estado = $2)
        AND ($3::boolean IS NULL OR verificado = $3)
    `;

    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `SELECT count(*)::int AS total FROM prestador ${where}`,
      parametros,
    );

    const filas = await this.dataSource.query<FilaPrestador[]>(
      `
        SELECT * FROM prestador
        ${where}
        ORDER BY creado_en DESC, id DESC
        LIMIT $4 OFFSET $5
      `,
      [...parametros, filtros.limit, (filtros.page - 1) * filtros.limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  /**
   * Actualiza solo los campos recibidos. Devuelve `null` si el prestador no
   * existe.
   */
  async actualizar(
    id: string,
    cambios: CambiosPrestador,
  ): Promise<FilaPrestador | null> {
    const asignaciones: string[] = [];
    const parametros: unknown[] = [];

    if (cambios.usuarioId !== undefined) {
      parametros.push(cambios.usuarioId);
      asignaciones.push(`usuario_id = $${parametros.length}::uuid`);
    }
    if (cambios.tipo !== undefined) {
      parametros.push(cambios.tipo);
      asignaciones.push(`tipo = $${parametros.length}`);
    }
    if (cambios.nombre !== undefined) {
      parametros.push(cambios.nombre);
      asignaciones.push(`nombre = $${parametros.length}`);
    }
    if (cambios.descripcion !== undefined) {
      parametros.push(cambios.descripcion);
      asignaciones.push(`descripcion = $${parametros.length}`);
    }
    if (cambios.telefono !== undefined) {
      parametros.push(cambios.telefono);
      asignaciones.push(`telefono = $${parametros.length}`);
    }
    if (cambios.whatsapp !== undefined) {
      parametros.push(cambios.whatsapp);
      asignaciones.push(`whatsapp = $${parametros.length}`);
    }
    if (cambios.correoContacto !== undefined) {
      parametros.push(cambios.correoContacto);
      asignaciones.push(`correo_contacto = $${parametros.length}`);
    }
    if (cambios.sitioWeb !== undefined) {
      parametros.push(cambios.sitioWeb);
      asignaciones.push(`sitio_web = $${parametros.length}`);
    }
    if (cambios.instagram !== undefined) {
      parametros.push(cambios.instagram);
      asignaciones.push(`instagram = $${parametros.length}`);
    }
    if (cambios.idiomas !== undefined) {
      parametros.push(cambios.idiomas);
      asignaciones.push(`idiomas = $${parametros.length}::text[]`);
    }
    if (cambios.verificado !== undefined) {
      parametros.push(cambios.verificado);
      asignaciones.push(`verificado = $${parametros.length}`);
    }
    if (cambios.estado !== undefined) {
      parametros.push(cambios.estado);
      asignaciones.push(`estado = $${parametros.length}`);
    }

    if (asignaciones.length === 0) {
      return this.buscarPorId(id);
    }

    parametros.push(id);
    // TypeORM devuelve `[filas, afectadas]` en UPDATE … RETURNING.
    const [filas] = await this.dataSource.query<[FilaPrestador[], number]>(
      `
        UPDATE prestador
        SET ${asignaciones.join(', ')}
        WHERE id = $${parametros.length}::uuid
        RETURNING *
      `,
      parametros,
    );

    return filas[0] ?? null;
  }
}
