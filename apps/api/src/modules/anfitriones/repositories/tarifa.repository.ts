import { Injectable } from '@nestjs/common';
import type { TipoPersonaTarifa, UnidadPrecio } from '@trekko/contracts';
import { DataSource } from 'typeorm';

export interface FilaTarifa {
  id: string;
  ficha_id: string;
  nombre: string;
  tipo_persona: TipoPersonaTarifa;
  precio: string;
  moneda: string;
  unidad: UnidadPrecio;
  condiciones: string | null;
  vigencia_inicio: string | null;
  vigencia_fin: string | null;
  es_base: boolean;
}

export interface DatosNuevaTarifa {
  fichaId: string;
  nombre: string;
  tipoPersona: TipoPersonaTarifa;
  precio: number;
  moneda: string;
  unidad: UnidadPrecio;
  condiciones: string | null;
  vigenciaInicio: string | null;
  vigenciaFin: string | null;
  esBase: boolean;
}

export interface CambiosTarifa {
  nombre?: string;
  tipoPersona?: TipoPersonaTarifa;
  precio?: number;
  moneda?: string;
  unidad?: UnidadPrecio;
  condiciones?: string | null;
  vigenciaInicio?: string | null;
  vigenciaFin?: string | null;
  esBase?: boolean;
}

const SELECT_TARIFA = `
  SELECT
    id, ficha_id, nombre, tipo_persona, precio, moneda, unidad,
    condiciones,
    vigencia_inicio::text AS vigencia_inicio,
    vigencia_fin::text AS vigencia_fin,
    es_base
  FROM tarifa
`;

/** Acceso a `tarifa` (E-51). SQL parametrizado, solo aquí. */
@Injectable()
export class TarifaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listarPorFicha(fichaId: string): Promise<FilaTarifa[]> {
    return this.dataSource.query<FilaTarifa[]>(
      `
        ${SELECT_TARIFA}
        WHERE ficha_id = $1::uuid
        ORDER BY es_base DESC, tipo_persona ASC, nombre ASC
      `,
      [fichaId],
    );
  }

  async buscarPorId(id: string): Promise<FilaTarifa | null> {
    const filas = await this.dataSource.query<FilaTarifa[]>(
      `${SELECT_TARIFA} WHERE id = $1::uuid`,
      [id],
    );
    return filas[0] ?? null;
  }

  /** Hay otra tarifa base en la ficha (excluyendo `excluirId`). */
  async existeOtraBase(fichaId: string, excluirId?: string): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1 FROM tarifa
          WHERE ficha_id = $1::uuid
            AND es_base = true
            AND ($2::uuid IS NULL OR id <> $2::uuid)
        ) AS existe
      `,
      [fichaId, excluirId ?? null],
    );
    return filas[0]?.existe === true;
  }

  async insertar(datos: DatosNuevaTarifa): Promise<FilaTarifa> {
    const filas = await this.dataSource.query<FilaTarifa[]>(
      `
        INSERT INTO tarifa (
          ficha_id, nombre, tipo_persona, precio, moneda, unidad,
          condiciones, vigencia_inicio, vigencia_fin, es_base
        )
        VALUES (
          $1::uuid, $2, $3, $4, $5, $6,
          $7, $8::date, $9::date, $10
        )
        RETURNING
          id, ficha_id, nombre, tipo_persona, precio, moneda, unidad,
          condiciones,
          vigencia_inicio::text AS vigencia_inicio,
          vigencia_fin::text AS vigencia_fin,
          es_base
      `,
      [
        datos.fichaId,
        datos.nombre,
        datos.tipoPersona,
        datos.precio,
        datos.moneda,
        datos.unidad,
        datos.condiciones,
        datos.vigenciaInicio,
        datos.vigenciaFin,
        datos.esBase,
      ],
    );
    return filas[0];
  }

  async actualizar(
    id: string,
    cambios: CambiosTarifa,
  ): Promise<FilaTarifa | null> {
    const asignaciones: string[] = [];
    const parametros: unknown[] = [];

    const agregar = (sql: (n: number) => string, valor: unknown): void => {
      parametros.push(valor);
      asignaciones.push(sql(parametros.length));
    };

    if (cambios.nombre !== undefined) {
      agregar((n) => `nombre = $${n}`, cambios.nombre);
    }
    if (cambios.tipoPersona !== undefined) {
      agregar((n) => `tipo_persona = $${n}`, cambios.tipoPersona);
    }
    if (cambios.precio !== undefined) {
      agregar((n) => `precio = $${n}`, cambios.precio);
    }
    if (cambios.moneda !== undefined) {
      agregar((n) => `moneda = $${n}`, cambios.moneda);
    }
    if (cambios.unidad !== undefined) {
      agregar((n) => `unidad = $${n}`, cambios.unidad);
    }
    if (cambios.condiciones !== undefined) {
      agregar((n) => `condiciones = $${n}`, cambios.condiciones);
    }
    if (cambios.vigenciaInicio !== undefined) {
      agregar((n) => `vigencia_inicio = $${n}::date`, cambios.vigenciaInicio);
    }
    if (cambios.vigenciaFin !== undefined) {
      agregar((n) => `vigencia_fin = $${n}::date`, cambios.vigenciaFin);
    }
    if (cambios.esBase !== undefined) {
      agregar((n) => `es_base = $${n}`, cambios.esBase);
    }

    if (asignaciones.length === 0) {
      return this.buscarPorId(id);
    }

    parametros.push(id);
    const [filas] = await this.dataSource.query<
      [Array<{ id: string }>, number]
    >(
      `
        UPDATE tarifa
        SET ${asignaciones.join(', ')}
        WHERE id = $${parametros.length}::uuid
        RETURNING id
      `,
      parametros,
    );

    if (filas.length === 0) {
      return null;
    }
    return this.buscarPorId(id);
  }

  async eliminar(id: string): Promise<boolean> {
    const [filas] = await this.dataSource.query<
      [Array<{ id: string }>, number]
    >(
      `DELETE FROM tarifa WHERE id = $1::uuid RETURNING id`,
      [id],
    );
    return filas.length > 0;
  }
}
