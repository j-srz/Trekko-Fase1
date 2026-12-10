import { Injectable } from '@nestjs/common';
import type { ContactoPoi, Horario } from '@trekko/contracts';
import { DataSource } from 'typeorm';

import {
  reemplazarFotos,
  reemplazarHorario,
} from '../../../database/esquema/horario-media';

/** Fila de lugar para la API (ficha + subtipo `poi`). */
export interface FilaLugar {
  id: string;
  negocio_id: string | null;
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  categoria_slug: string;
  categoria_nombre: string;
  municipio_id: number;
  destino_id: number;
  lat: number;
  lng: number;
  direccion: string | null;
  calle: string | null;
  num_exterior: string | null;
  num_interior: string | null;
  colonia: string | null;
  zona: string | null;
  localidad: string | null;
  codigo_postal: string | null;
  referencias: string | null;
  costo_promedio: string;
  duracion_visita_min: number;
  horario: Horario;
  telefono: string | null;
  whatsapp: string | null;
  sitio_web: string | null;
  instagram: string | null;
  fotos: string[];
  punto_seguro: boolean;
  es_ejemplo: boolean;
  estado: string;
  activo: boolean;
  creado_en: Date;
  actualizado_en: Date;
}

export interface DatosNuevoLugar {
  negocioId: string;
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  municipioId: number;
  destinoId: number | null;
  lat: number;
  lng: number;
  direccion: string | null;
  calle: string | null;
  numExterior: string | null;
  numInterior: string | null;
  colonia: string | null;
  zona: string | null;
  localidad: string | null;
  codigoPostal: string | null;
  referencias: string | null;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  contacto: ContactoPoi;
  telefono: string | null;
  whatsapp: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  fotos: string[];
  puntoSeguro: boolean;
  esEjemplo: boolean;
  estado: 'publicado' | 'oculto';
}

export interface CambiosLugar {
  nombre?: string;
  descripcion?: string;
  categoriaId?: number;
  municipioId?: number;
  destinoId?: number;
  lat?: number;
  lng?: number;
  direccion?: string;
  calle?: string;
  numExterior?: string;
  numInterior?: string;
  colonia?: string;
  zona?: string;
  localidad?: string;
  codigoPostal?: string;
  referencias?: string;
  costoPromedio?: number;
  duracionVisitaMin?: number;
  horario?: Horario;
  telefono?: string | null;
  whatsapp?: string | null;
  sitioWeb?: string | null;
  instagram?: string | null;
  fotos?: string[];
  puntoSeguro?: boolean;
  esEjemplo?: boolean;
  activo?: boolean;
  estado?: string;
}

const SELECT_LUGAR = `
  SELECT
    f.id,
    p.negocio_id,
    f.nombre,
    f.descripcion,
    f.categoria_id,
    c.slug AS categoria_slug,
    c.nombre AS categoria_nombre,
    p.municipio_id,
    p.destino_id,
    ST_Y(p.ubicacion) AS lat,
    ST_X(p.ubicacion) AS lng,
    p.direccion,
    p.calle,
    p.num_exterior,
    p.num_interior,
    p.colonia,
    p.zona,
    p.localidad,
    p.codigo_postal,
    p.referencias,
    f.costo_estimado AS costo_promedio,
    COALESCE(f.duracion_visita_min, p.duracion_visita_min) AS duracion_visita_min,
    horario_de_lugar(p.id) AS horario,
    f.telefono,
    f.whatsapp,
    f.sitio_web,
    f.instagram,
    fotos_de_lugar(p.id) AS fotos,
    p.punto_seguro,
    f.es_ejemplo,
    f.estado,
    p.activo,
    f.creado_en,
    f.actualizado_en
  FROM poi p
  JOIN ficha f ON f.id = p.ficha_id AND f.tipo = 'lugar'
  JOIN categoria c ON c.id = f.categoria_id
`;

/** Acceso al subtipo `lugar` (poi). SQL parametrizado, solo aquí. */
@Injectable()
export class LugarRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertar(datos: DatosNuevoLugar): Promise<FilaLugar> {
    const filas = await this.dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id,
          destino_id, ubicacion, direccion,
          calle, num_exterior, num_interior, colonia, zona, localidad,
          codigo_postal, referencias,
          costo_promedio, duracion_visita_min,
          telefono, whatsapp, sitio_web,
          negocio_id, punto_seguro, es_ejemplo, activo
        )
        VALUES (
          $1, $2, $3::smallint, $4::smallint,
          COALESCE(
            $5::smallint,
            (SELECT id FROM destino WHERE municipio_id = $4::smallint ORDER BY id LIMIT 1)
          ),
          ST_SetSRID(ST_MakePoint($7, $6), 4326), $8,
          $9, $10, $11, $12, $13, $14,
          $15, $16,
          $17, $18::smallint,
          $19, $20, $21,
          $22::uuid, $23, $24, $25
        )
        RETURNING id
      `,
      [
        datos.nombre,
        datos.descripcion,
        datos.categoriaId,
        datos.municipioId,
        datos.destinoId,
        datos.lat,
        datos.lng,
        datos.direccion,
        datos.calle,
        datos.numExterior,
        datos.numInterior,
        datos.colonia,
        datos.zona,
        datos.localidad,
        datos.codigoPostal,
        datos.referencias,
        datos.costoPromedio,
        datos.duracionVisitaMin,
        datos.telefono,
        datos.whatsapp,
        datos.sitioWeb,
        datos.negocioId,
        datos.puntoSeguro,
        datos.esEjemplo,
        datos.estado === 'publicado',
      ],
    );

    const id = filas[0].id;
    await reemplazarHorario(this.dataSource, id, datos.horario);
    await reemplazarFotos(this.dataSource, id, id, datos.fotos);
    if (datos.instagram) {
      await this.dataSource.query(
        `UPDATE ficha SET instagram = $2 WHERE id = $1::uuid`,
        [id, datos.instagram],
      );
    }
    if (datos.estado === 'oculto') {
      await this.dataSource.query(
        `UPDATE ficha SET estado = 'oculto' WHERE id = $1::uuid`,
        [id],
      );
    }

    return (await this.buscarPorFichaId(id)) as FilaLugar;
  }

  async buscarPorFichaId(id: string): Promise<FilaLugar | null> {
    const filas = await this.dataSource.query<FilaLugar[]>(
      `${SELECT_LUGAR} WHERE f.id = $1::uuid`,
      [id],
    );
    return filas[0] ?? null;
  }

  /** Lugares de un negocio (`GET /negocios/:id/lugares`). */
  async listarPorNegocio(negocioId: string): Promise<FilaLugar[]> {
    return this.dataSource.query<FilaLugar[]>(
      `
        ${SELECT_LUGAR}
        WHERE p.negocio_id = $1::uuid
        ORDER BY f.nombre ASC, f.id ASC
      `,
      [negocioId],
    );
  }

  async actualizar(
    id: string,
    cambios: CambiosLugar,
  ): Promise<FilaLugar | null> {
    return this.dataSource.transaction(async (manager) => {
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
        agregar(
          (n) => `categoria_id = $${n}::smallint`,
          cambios.categoriaId,
        );
      }
      if (cambios.municipioId !== undefined) {
        agregar(
          (n) => `municipio_id = $${n}::smallint`,
          cambios.municipioId,
        );
      }
      if (cambios.destinoId !== undefined) {
        agregar((n) => `destino_id = $${n}::smallint`, cambios.destinoId);
      }
      if (cambios.lat !== undefined && cambios.lng !== undefined) {
        parametros.push(cambios.lat);
        const lat = parametros.length;
        parametros.push(cambios.lng);
        const lng = parametros.length;
        asignaciones.push(
          `ubicacion = ST_SetSRID(ST_MakePoint($${lng}, $${lat}), 4326)`,
        );
      }
      if (cambios.direccion !== undefined) {
        agregar((n) => `direccion = $${n}`, cambios.direccion);
      }
      if (cambios.calle !== undefined) {
        agregar((n) => `calle = $${n}`, cambios.calle);
      }
      if (cambios.numExterior !== undefined) {
        agregar((n) => `num_exterior = $${n}`, cambios.numExterior);
      }
      if (cambios.numInterior !== undefined) {
        agregar((n) => `num_interior = $${n}`, cambios.numInterior);
      }
      if (cambios.colonia !== undefined) {
        agregar((n) => `colonia = $${n}`, cambios.colonia);
      }
      if (cambios.zona !== undefined) {
        agregar((n) => `zona = $${n}`, cambios.zona);
      }
      if (cambios.localidad !== undefined) {
        agregar((n) => `localidad = $${n}`, cambios.localidad);
      }
      if (cambios.codigoPostal !== undefined) {
        agregar((n) => `codigo_postal = $${n}`, cambios.codigoPostal);
      }
      if (cambios.referencias !== undefined) {
        agregar((n) => `referencias = $${n}`, cambios.referencias);
      }
      if (cambios.costoPromedio !== undefined) {
        agregar((n) => `costo_promedio = $${n}`, cambios.costoPromedio);
      }
      if (cambios.duracionVisitaMin !== undefined) {
        agregar(
          (n) => `duracion_visita_min = $${n}::smallint`,
          cambios.duracionVisitaMin,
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
      if (cambios.puntoSeguro !== undefined) {
        agregar((n) => `punto_seguro = $${n}`, cambios.puntoSeguro);
      }
      if (cambios.esEjemplo !== undefined) {
        agregar((n) => `es_ejemplo = $${n}`, cambios.esEjemplo);
      }
      if (cambios.activo !== undefined) {
        agregar((n) => `activo = $${n}`, cambios.activo);
      }

      if (asignaciones.length > 0) {
        parametros.push(id);
        await manager.query(
          `
            UPDATE poi
            SET ${asignaciones.join(', ')}
            WHERE ficha_id = $${parametros.length}::uuid
          `,
          parametros,
        );
      }

      if (cambios.estado !== undefined) {
        await manager.query(
          `UPDATE ficha SET estado = $2 WHERE id = $1::uuid`,
          [id, cambios.estado],
        );
      }
      if (cambios.instagram !== undefined) {
        await manager.query(
          `UPDATE ficha SET instagram = $2 WHERE id = $1::uuid`,
          [id, cambios.instagram],
        );
      }
      if (cambios.horario !== undefined) {
        await reemplazarHorario(manager, id, cambios.horario);
      }
      if (cambios.fotos !== undefined) {
        await reemplazarFotos(manager, id, id, cambios.fotos);
      }

      const filas = await manager.query<FilaLugar[]>(
        `${SELECT_LUGAR} WHERE f.id = $1::uuid`,
        [id],
      );
      return filas[0] ?? null;
    });
  }
}
