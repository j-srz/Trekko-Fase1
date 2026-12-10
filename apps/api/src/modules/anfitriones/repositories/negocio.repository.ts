import { Injectable } from '@nestjs/common';
import type { ContactoNegocio } from '@trekko/contracts';
import { DataSource } from 'typeorm';

/** Fila cruda de `negocio` (snake_case, tal como la devuelve PostgreSQL). */
export interface FilaNegocio {
  id: string;
  propietario_id: string | null;
  prestador_id: string | null;
  nombre: string;
  categoria_id: number;
  contacto: ContactoNegocio;
  verificado: boolean;
  creado_por: string | null;
  created_at: Date;
  updated_at: Date;
}

/** Datos para dar de alta un negocio desde el panel interno. */
export interface DatosNuevoNegocio {
  nombre: string;
  categoriaId: number;
  contacto: ContactoNegocio;
  propietarioId: string | null;
  creadoPor: string;
}

/** Cambios posibles sobre `negocio` (A-01 y E-21). */
export interface CambiosNegocio {
  nombre?: string;
  categoriaId?: number;
  contacto?: ContactoNegocio;
  propietarioId?: string;
  /** Vínculo con el prestador; `null` lo desasigna (OLA-2-B1). */
  prestadorId?: string | null;
}

/**
 * ÚNICO acceso a la tabla `negocio` (01 §2.2 R3). Todo el SQL es parametrizado.
 */
@Injectable()
export class NegocioRepository {
  constructor(private readonly dataSource: DataSource) {}

  async crear(datos: DatosNuevoNegocio): Promise<FilaNegocio> {
    const filas = await this.dataSource.query<FilaNegocio[]>(
      `
        INSERT INTO negocio (nombre, categoria_id, contacto, propietario_id, creado_por)
        VALUES ($1, $2, $3::jsonb, $4::uuid, $5::uuid)
        RETURNING *
      `,
      [
        datos.nombre,
        datos.categoriaId,
        JSON.stringify(datos.contacto),
        datos.propietarioId,
        datos.creadoPor,
      ],
    );

    return filas[0];
  }

  async buscarPorId(id: string): Promise<FilaNegocio | null> {
    const filas = await this.dataSource.query<FilaNegocio[]>(
      'SELECT * FROM negocio WHERE id = $1::uuid',
      [id],
    );
    return filas[0] ?? null;
  }

  /**
   * Actualiza solo los campos recibidos. Devuelve `null` si el negocio no
   * existe (el servicio responde 404).
   */
  async actualizar(
    id: string,
    cambios: CambiosNegocio,
  ): Promise<FilaNegocio | null> {
    const asignaciones: string[] = [];
    const parametros: unknown[] = [];

    if (cambios.nombre !== undefined) {
      parametros.push(cambios.nombre);
      asignaciones.push(`nombre = $${parametros.length}`);
    }
    if (cambios.categoriaId !== undefined) {
      parametros.push(cambios.categoriaId);
      asignaciones.push(`categoria_id = $${parametros.length}::smallint`);
    }
    if (cambios.contacto !== undefined) {
      parametros.push(JSON.stringify(cambios.contacto));
      asignaciones.push(`contacto = $${parametros.length}::jsonb`);
    }
    if (cambios.propietarioId !== undefined) {
      parametros.push(cambios.propietarioId);
      asignaciones.push(`propietario_id = $${parametros.length}::uuid`);
    }
    if (cambios.prestadorId !== undefined) {
      parametros.push(cambios.prestadorId);
      asignaciones.push(`prestador_id = $${parametros.length}::uuid`);
    }

    if (asignaciones.length === 0) {
      return this.buscarPorId(id);
    }

    parametros.push(id);
    // TypeORM devuelve `[filas, afectadas]` en UPDATE … RETURNING.
    const [filas] = await this.dataSource.query<[FilaNegocio[], number]>(
      `
        UPDATE negocio
        SET ${asignaciones.join(', ')}
        WHERE id = $${parametros.length}::uuid
        RETURNING *
      `,
      parametros,
    );

    return filas[0] ?? null;
  }

  /** `true` solo si el negocio existe y pertenece al usuario indicado. */
  async esPropietario(negocioId: string, usuarioId: string): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1 FROM negocio
          WHERE id = $1::uuid AND propietario_id = $2::uuid
        ) AS existe
      `,
      [negocioId, usuarioId],
    );
    return filas[0]?.existe === true;
  }
}
