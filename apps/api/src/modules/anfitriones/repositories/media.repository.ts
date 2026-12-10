import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface FilaMedia {
  id: string;
  ficha_id: string | null;
  poi_id: string | null;
  url: string;
  miniatura_url: string | null;
  alt: string | null;
  credito: string | null;
  orden: number;
  es_portada: boolean;
  creado_en: Date;
}

export interface DatosNuevaMedia {
  fichaId: string | null;
  poiId: string | null;
  url: string;
  miniaturaUrl: string | null;
  alt: string | null;
  credito: string | null;
  orden: number;
  esPortada: boolean;
}

/** Acceso a `media` (E-54). SQL parametrizado, solo aquí. */
@Injectable()
export class MediaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevaMedia): Promise<FilaMedia> {
    const filas = await this.dataSource.query<FilaMedia[]>(
      `
        INSERT INTO media (
          ficha_id, poi_id, url, miniatura_url, alt, credito, orden, es_portada
        )
        VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7::smallint, $8)
        RETURNING *
      `,
      [
        datos.fichaId,
        datos.poiId,
        datos.url,
        datos.miniaturaUrl,
        datos.alt,
        datos.credito,
        datos.orden,
        datos.esPortada,
      ],
    );
    return filas[0];
  }

  /**
   * Fotos de una ficha (`GET /fichas/:id`). Un lugar es a la vez `ficha` y
   * `poi`; se aceptan ambas columnas para no perder fotos de Ola 1.
   * Orden: portada primero, luego `orden` y antigüedad.
   */
  async listarPorFicha(fichaId: string): Promise<FilaMedia[]> {
    return this.dataSource.query<FilaMedia[]>(
      `
        SELECT *
        FROM media
        WHERE ficha_id = $1::uuid
           OR poi_id = $1::uuid
        ORDER BY es_portada DESC, orden ASC, creado_en ASC, id ASC
      `,
      [fichaId],
    );
  }

  /** `negocio_id` de un POI existente (validación y propiedad de media). */
  async negocioDePoi(poiId: string): Promise<string | null | undefined> {
    const filas = await this.dataSource.query<
      Array<{ negocio_id: string | null }>
    >('SELECT negocio_id FROM poi WHERE id = $1::uuid', [poiId]);
    return filas.length === 0 ? undefined : filas[0].negocio_id;
  }
}
