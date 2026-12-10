import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { EntityManager } from 'typeorm';

import { MUNICIPIOS_F1 } from './municipios';

/**
 * OLA-1-B5 — destinos turísticos de Fase 1.
 *
 * El destino separa el lugar turístico del municipio administrativo. Las
 * claves INEGI se validan contra `municipios.csv` y contra la tabla
 * `municipio`; Pabellón de Hidalgo pertenece a Rincón de Romos (`01007`).
 */
export interface DestinoSeed {
  slug: string;
  nombre: string;
  municipioClave: string;
  claveInegi: string;
  esPuebloMagico: boolean;
  zoomMapa: number;
}

export const RUTA_CSV_DESTINOS = resolve(__dirname, 'data', 'destinos.csv');

const ENCABEZADO = 'slug,nombre,municipio_clave,clave_inegi,es_pueblo_magico,zoom_mapa';

export function leerDestinosCsv(ruta: string = RUTA_CSV_DESTINOS): DestinoSeed[] {
  let contenido: string;
  try {
    contenido = readFileSync(ruta, 'utf8');
  } catch {
    throw new Error(
      `No se pudo leer el CSV de destinos en ${ruta}. ` +
        'Los destinos y sus claves INEGI no se generan.',
    );
  }

  const lineas = contenido
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0 && !linea.startsWith('#'));

  const [encabezado, ...filas] = lineas;
  if (encabezado !== ENCABEZADO) {
    throw new Error(
      `El CSV de destinos debe empezar con "${ENCABEZADO}" (recibido: "${encabezado ?? ''}").`,
    );
  }

  const municipios = new Map(MUNICIPIOS_F1.map((municipio) => [municipio.clave, municipio]));
  const vistos = new Set<string>();

  return filas.map((linea, indice) => {
    const numeroLinea = indice + 2;
    const columnas = linea.split(',').map((columna) => columna.trim());
    if (columnas.length !== 6) {
      throw new Error(
        `Línea ${numeroLinea} del CSV de destinos: se esperaban 6 columnas y hay ${columnas.length}.`,
      );
    }

    const [slug, nombre, municipioClave, claveInegi, puebloMagico, zoom] = columnas;
    if (!slug || !nombre || !municipioClave || !claveInegi) {
      throw new Error(`Línea ${numeroLinea} del CSV de destinos: hay una columna obligatoria vacía.`);
    }
    if (vistos.has(slug)) {
      throw new Error(`Línea ${numeroLinea} del CSV de destinos: el slug "${slug}" está duplicado.`);
    }

    const municipio = municipios.get(municipioClave);
    if (!municipio) {
      throw new Error(`Línea ${numeroLinea}: municipio desconocido "${municipioClave}".`);
    }
    if (municipio.claveInegi !== claveInegi) {
      throw new Error(
        `Línea ${numeroLinea}: la clave INEGI ${claveInegi} no corresponde a ${municipioClave} (${municipio.claveInegi}).`,
      );
    }
    if (puebloMagico !== 'true' && puebloMagico !== 'false') {
      throw new Error(`Línea ${numeroLinea}: es_pueblo_magico debe ser true o false.`);
    }

    const zoomMapa = Number(zoom);
    if (!Number.isInteger(zoomMapa) || zoomMapa < 1 || zoomMapa > 22) {
      throw new Error(`Línea ${numeroLinea}: zoom_mapa debe ser un entero entre 1 y 22.`);
    }

    vistos.add(slug);
    return {
      slug,
      nombre,
      municipioClave,
      claveInegi,
      esPuebloMagico: puebloMagico === 'true',
      zoomMapa,
    };
  });
}

/** Inserta o actualiza destinos; el centro sale del centroide del municipio. */
export async function sembrarDestinos(
  manager: EntityManager,
  destinos: readonly DestinoSeed[] = leerDestinosCsv(),
): Promise<number> {
  let afectados = 0;
  for (const destino of destinos) {
    const filas = await manager.query<Array<{ id: number }>>(
      `
        INSERT INTO destino (slug, nombre, municipio_id, es_pueblo_magico, centro, zoom_mapa)
        SELECT $1, $2, m.id, $4, m.centroide, $5
        FROM municipio m
        WHERE m.clave = $3
        ON CONFLICT (slug) DO UPDATE
          SET nombre = EXCLUDED.nombre,
              municipio_id = EXCLUDED.municipio_id,
              es_pueblo_magico = EXCLUDED.es_pueblo_magico,
              centro = EXCLUDED.centro,
              zoom_mapa = EXCLUDED.zoom_mapa
        RETURNING id
      `,
      [
        destino.slug,
        destino.nombre,
        destino.municipioClave,
        destino.esPuebloMagico,
        destino.zoomMapa,
      ],
    );
    if (filas.length === 0) {
      throw new Error(
        `No existe el municipio "${destino.municipioClave}" para el destino "${destino.slug}".`,
      );
    }
    afectados += 1;
  }
  return afectados;
}
