import { Injectable } from '@nestjs/common';
import type { FuenteDuracion } from '@trekko/contracts';
import { DataSource } from 'typeorm';

export interface FilaDuracionObservada {
  ficha_id: string;
  fuente: FuenteDuracion;
  p50_min: number | null;
  p90_min: number | null;
  n: number;
  actualizado_en: Date;
}

/** Acceso a `duracion_observada` (E-55). SQL parametrizado, solo aquí. */
@Injectable()
export class DuracionRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listarPorFicha(fichaId: string): Promise<FilaDuracionObservada[]> {
    return this.dataSource.query<FilaDuracionObservada[]>(
      `
        SELECT ficha_id, fuente, p50_min, p90_min, n, actualizado_en
        FROM duracion_observada
        WHERE ficha_id = $1::uuid
        ORDER BY fuente ASC
      `,
      [fichaId],
    );
  }
}
