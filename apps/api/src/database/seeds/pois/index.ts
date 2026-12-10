import type { EntityManager } from 'typeorm';

import {
  reemplazarFotos,
  reemplazarHorario,
} from '../../esquema/horario-media';
import type { MunicipioSeed } from '../municipios';
import { construirPoisF1, TOTAL_POIS_POR_MUNICIPIO } from './generador';
import type { PoiSemilla, ResultadoPois } from './tipos';

export { PERFILES_MUNICIPIOS } from './perfiles';
export {
  construirPoisF1,
  construirPoisMunicipio,
  TOTAL_POIS_POR_MUNICIPIO,
} from './generador';
export type { PoiSemilla, ResultadoPois } from './tipos';

/**
 * Catálogo de Fase 1: ~100 lugares por municipio (5 municipios = ~500).
 *
 * Sustituye a los 12 POIs `[DEMO]` de DB-03 por un catálogo con nombres
 * verosímiles, fotos públicas y sin etiquetas de demostración. La idempotencia
 * es por `(nombre, municipio_id)`, no solo por nombre: los nombres se repiten
 * entre municipios.
 */
export async function sembrarPois(
  manager: EntityManager,
  municipios: readonly MunicipioSeed[],
  pois: readonly PoiSemilla[] = construirPoisF1(municipios),
): Promise<ResultadoPois> {
  await exigirCatalogos(manager, pois);
  await limpiarLegadoDemo(manager);

  let insertados = 0;
  for (const poi of pois) {
    const filas = await manager.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id, ubicacion, direccion,
          costo_promedio, duracion_visita_min, telefono, whatsapp, sitio_web,
          destacado, punto_seguro, calificacion_promedio, num_resenas,
          puntuacion_visible, verificado_en_campo, activo, es_ejemplo
        )
        SELECT
          $1::varchar(150), $2, c.id, m.id,
          ST_SetSRID(ST_MakePoint($3, $4), 4326),
          $5, $6::numeric, $7::smallint,
          $8::text, $9::text, $10::text,
          $11, $12, $13::numeric, $14::integer, $15::numeric,
          $16, true, true
        FROM categoria c, municipio m
        WHERE c.slug = $17
          AND m.clave = $18
          AND NOT EXISTS (
            SELECT 1 FROM poi p
            WHERE p.nombre = $1::varchar(150)
              AND p.municipio_id = m.id
          )
        RETURNING id
      `,
      [
        poi.nombre,
        poi.descripcion,
        // PostGIS: longitud primero (01 §4).
        poi.lng,
        poi.lat,
        poi.direccion,
        poi.costoPromedio,
        poi.duracionVisitaMin,
        poi.contacto.telefono ?? null,
        poi.contacto.whatsapp ?? null,
        poi.contacto.sitioWeb ?? null,
        poi.destacado,
        poi.puntoSeguro,
        poi.calificacionPromedio,
        poi.numResenas,
        poi.puntuacionVisible,
        poi.verificadoEnCampo,
        poi.categoriaSlug,
        poi.municipioClave,
      ],
    );

    if (filas.length > 0) {
      insertados += 1;
      await reemplazarHorario(manager, filas[0].id, poi.horario);
      await reemplazarFotos(manager, filas[0].id, filas[0].id, poi.fotos);
    }
  }

  return {
    insertados,
    existentes: pois.length - insertados,
    total: pois.length,
  };
}

async function exigirCatalogos(
  manager: EntityManager,
  pois: readonly PoiSemilla[],
): Promise<void> {
  const categorias = await manager.query<Array<{ slug: string }>>('SELECT slug FROM categoria');
  const municipios = await manager.query<Array<{ clave: string }>>('SELECT clave FROM municipio');

  const slugs = new Set(categorias.map((fila) => fila.slug));
  const claves = new Set(municipios.map((fila) => fila.clave));

  const categoriasFaltantes = [...new Set(pois.map((poi) => poi.categoriaSlug))].filter(
    (slug) => !slugs.has(slug),
  );
  const municipiosFaltantes = [...new Set(pois.map((poi) => poi.municipioClave))].filter(
    (clave) => !claves.has(clave),
  );

  if (categoriasFaltantes.length > 0 || municipiosFaltantes.length > 0) {
    throw new Error(
      'El catálogo referencia catálogos inexistentes. ' +
        `Categorías: [${categoriasFaltantes.join(', ')}]. ` +
        `Municipios: [${municipiosFaltantes.join(', ')}].`,
    );
  }
}

/**
 * Limpia los 12 POIs `[DEMO]` que dejó DB-03 en bases ya existentes:
 * quita el prefijo, reemplaza la descripción ficticia, elimina el teléfono de
 * prueba y asegura fotos. No borra filas: pueden estar referenciadas por rutas
 * o itinerarios guardados.
 */
async function limpiarLegadoDemo(manager: EntityManager): Promise<void> {
  await manager.query(`
    UPDATE poi p
    SET nombre = btrim(regexp_replace(p.nombre, '^\\[DEMO\\]\\s*', '')),
        descripcion = 'Lugar de interés local en ' || m.nombre || '.',
        telefono = NULL,
        whatsapp = NULL,
        sitio_web = NULL,
        es_ejemplo = true
    FROM municipio m
    WHERE p.municipio_id = m.id
      AND p.nombre LIKE '[DEMO]%'
  `);
}

/** Total esperado del seed; útil para pruebas y bitácoras. */
export const TOTAL_POIS_F1 = TOTAL_POIS_POR_MUNICIPIO * 5;
