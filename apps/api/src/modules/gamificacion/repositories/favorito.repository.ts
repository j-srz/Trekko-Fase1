import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** Acceso a `favorito` (E-52). SQL parametrizado, solo aquí. */
@Injectable()
export class FavoritoRepository {
  constructor(private readonly dataSource: DataSource) {}

  async agregar(usuarioId: string, fichaId: string): Promise<void> {
    await this.dataSource.query(
      `
        INSERT INTO favorito (usuario_id, ficha_id)
        VALUES ($1::uuid, $2::uuid)
        ON CONFLICT (usuario_id, ficha_id) DO NOTHING
      `,
      [usuarioId, fichaId],
    );
  }

  async quitar(usuarioId: string, fichaId: string): Promise<void> {
    await this.dataSource.query(
      'DELETE FROM favorito WHERE usuario_id = $1::uuid AND ficha_id = $2::uuid',
      [usuarioId, fichaId],
    );
  }

  async existe(usuarioId: string, fichaId: string): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1 FROM favorito
          WHERE usuario_id = $1::uuid AND ficha_id = $2::uuid
        ) AS existe
      `,
      [usuarioId, fichaId],
    );
    return filas[0]?.existe === true;
  }
}
