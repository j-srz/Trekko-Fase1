import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { MunicipioPublico } from '@trekko/contracts';

interface FilaMunicipio {
  id: number;
  clave: string;
  nombre: string;
  es_pueblo_magico: boolean;
  lat: number;
  lng: number;
}

/** Acceso a `municipio` (DB-02). Solo lectura en BACK-03. */
@Injectable()
export class MunicipioRepository {
  constructor(private readonly dataSource: DataSource) {}

  async listar(): Promise<MunicipioPublico[]> {
    const filas = await this.dataSource.query<FilaMunicipio[]>(
      `
        SELECT
          id,
          clave,
          nombre,
          es_pueblo_magico,
          ST_Y(centroide) AS lat,
          ST_X(centroide) AS lng
        FROM municipio
        ORDER BY nombre ASC
      `,
    );

    return filas.map((fila) => ({
      id: fila.id,
      clave: fila.clave,
      nombre: fila.nombre,
      esPuebloMagico: fila.es_pueblo_magico,
      centroide: { lat: fila.lat, lng: fila.lng },
    }));
  }
}
