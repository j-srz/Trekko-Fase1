import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { CategoriaPublica, TipoGastoCategoria } from '@trekko/contracts';

interface FilaCategoria {
  id: number;
  slug: string;
  nombre: string;
  tipo_gasto: TipoGastoCategoria;
  icono: string | null;
}

/** Acceso a `categoria` (DB-02). Solo lectura en BACK-03. */
@Injectable()
export class CategoriaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listar(): Promise<CategoriaPublica[]> {
    const filas = await this.dataSource.query<FilaCategoria[]>(
      `
        SELECT id, slug, nombre, tipo_gasto, icono
        FROM categoria
        ORDER BY id ASC
      `,
    );

    return filas.map((fila) => ({
      id: fila.id,
      slug: fila.slug,
      nombre: fila.nombre,
      tipoGasto: fila.tipo_gasto,
      icono: fila.icono,
    }));
  }

  async listarSlugs(): Promise<string[]> {
    const filas = await this.dataSource.query<Array<{ slug: string }>>(
      'SELECT slug FROM categoria ORDER BY id ASC',
    );
    return filas.map((fila) => fila.slug);
  }
}
