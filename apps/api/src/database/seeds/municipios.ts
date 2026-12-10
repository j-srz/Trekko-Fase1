import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { EntityManager } from 'typeorm';

/**
 * DB-03 — Municipios de Fase 1.
 *
 * Los centroides NO se inventan: se leen de `data/municipios.csv`, generado a
 * partir del Catálogo Único de Claves Geoestadísticas de INEGI
 * (https://gaia.inegi.org.mx/wscatgeo/v2/localidades/{cvegeoMun}). La fuente
 * exacta por municipio queda registrada en `MODIFICACIONES.md` y
 * `docs/DECISIONES.md` (DB03-02).
 */
export interface MunicipioSeed {
  clave: string;
  claveInegi: string;
  nombre: string;
  esPuebloMagico: boolean;
  lat: number;
  lng: number;
}

interface MunicipioF1 {
  clave: string;
  claveInegi: string;
  nombre: string;
  esPuebloMagico: boolean;
}

/**
 * Catálogo de municipios del paso (§4). La spec solo fija `clave` y
 * `es_pueblo_magico`; el `nombre` visible usa la denominación oficial de INEGI
 * (decisión DB03-03).
 */
export const MUNICIPIOS_F1: readonly MunicipioF1[] = [
  { clave: 'aguascalientes', claveInegi: '01001', nombre: 'Aguascalientes', esPuebloMagico: false },
  { clave: 'calvillo', claveInegi: '01003', nombre: 'Calvillo', esPuebloMagico: true },
  { clave: 'real-de-asientos', claveInegi: '01002', nombre: 'Real de Asientos', esPuebloMagico: true },
  { clave: 'san-jose-de-gracia', claveInegi: '01008', nombre: 'San José de Gracia', esPuebloMagico: true },
  { clave: 'pabellon-de-hidalgo', claveInegi: '01007', nombre: 'Pabellón de Hidalgo', esPuebloMagico: true },
];

/** Ruta del CSV junto a este archivo (funciona en `tsx` y en `dist`). */
export const RUTA_CSV_MUNICIPIOS = resolve(__dirname, 'data', 'municipios.csv');

/**
 * Caja de validación del CSV. No sustituye a la fuente: solo detecta filas
 * corruptas o intercambios de latitud/longitud antes de escribir en la BD.
 */
const LIMITES_AGUASCALIENTES = {
  latMin: 21,
  latMax: 23,
  lngMin: -103.5,
  lngMax: -101.5,
} as const;

interface CoordenadasCsv {
  lat: number;
  lng: number;
}

/** Lee y valida `data/municipios.csv` (`clave,lat,lng`). */
export function leerMunicipiosCsv(ruta: string = RUTA_CSV_MUNICIPIOS): MunicipioSeed[] {
  let contenido: string;
  try {
    contenido = readFileSync(ruta, 'utf8');
  } catch {
    throw new Error(
      `No se pudo leer el CSV de municipios en ${ruta}. ` +
        'DB-03 exige los centroides oficiales de INEGI; no se generan coordenadas.',
    );
  }

  const lineas = contenido
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0 && !linea.startsWith('#'));

  const [encabezado, ...filas] = lineas;
  if (!encabezado || encabezado.toLowerCase().replace(/\s/g, '') !== 'clave,lat,lng') {
    throw new Error(
      `El CSV de municipios debe empezar con el encabezado "clave,lat,lng" (recibido: "${
        encabezado ?? ''
      }").`,
    );
  }

  const porClave = new Map<string, CoordenadasCsv>();

  filas.forEach((linea, indice) => {
    const numeroLinea = indice + 2;
    const columnas = linea.split(',').map((columna) => columna.trim());
    if (columnas.length !== 3) {
      throw new Error(`Línea ${numeroLinea} del CSV: se esperaban 3 columnas y hay ${columnas.length}.`);
    }

    const [clave, latTexto, lngTexto] = columnas;
    if (!clave || !latTexto || !lngTexto) {
      throw new Error(`Línea ${numeroLinea} del CSV: hay una columna vacía.`);
    }

    if (porClave.has(clave)) {
      throw new Error(`Línea ${numeroLinea} del CSV: la clave "${clave}" está duplicada.`);
    }

    const lat = Number(latTexto);
    const lng = Number(lngTexto);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error(`Línea ${numeroLinea} del CSV: lat/lng no son números válidos.`);
    }

    if (
      lat < LIMITES_AGUASCALIENTES.latMin ||
      lat > LIMITES_AGUASCALIENTES.latMax ||
      lng < LIMITES_AGUASCALIENTES.lngMin ||
      lng > LIMITES_AGUASCALIENTES.lngMax
    ) {
      throw new Error(
        `Línea ${numeroLinea} del CSV: (${lat}, ${lng}) queda fuera de Aguascalientes. ` +
          'Revisa que lat/lng no estén intercambiadas.',
      );
    }

    porClave.set(clave, { lat, lng });
  });

  const esperadas = MUNICIPIOS_F1.map((municipio) => municipio.clave);
  const faltantes = esperadas.filter((clave) => !porClave.has(clave));
  const sobrantes = [...porClave.keys()].filter((clave) => !esperadas.includes(clave));

  if (faltantes.length > 0 || sobrantes.length > 0) {
    throw new Error(
      'El CSV de municipios no coincide con las 5 claves de DB-03. ' +
        `Faltantes: [${faltantes.join(', ')}]. Sobrantes: [${sobrantes.join(', ')}].`,
    );
  }

  return MUNICIPIOS_F1.map((municipio) => {
    const coordenadas = porClave.get(municipio.clave);
    if (!coordenadas) {
      throw new Error(`Falta la coordenada del municipio "${municipio.clave}".`);
    }
    return { ...municipio, lat: coordenadas.lat, lng: coordenadas.lng };
  });
}

/**
 * Inserta/actualiza los municipios. Idempotente por `clave` (UNIQUE del DDL):
 * correr el seed dos veces no duplica y mantiene el centroide alineado al CSV.
 */
export async function sembrarMunicipios(
  manager: EntityManager,
  municipios: readonly MunicipioSeed[],
): Promise<void> {
  for (const municipio of municipios) {
    await manager.query(
      `
        INSERT INTO municipio (clave, clave_inegi, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326))
        ON CONFLICT (clave) DO UPDATE
          SET clave_inegi = EXCLUDED.clave_inegi,
              nombre = EXCLUDED.nombre,
              es_pueblo_magico = EXCLUDED.es_pueblo_magico,
              centroide = EXCLUDED.centroide
      `,
      [
        municipio.clave,
        municipio.claveInegi,
        municipio.nombre,
        municipio.esPuebloMagico,
        // PostGIS: longitud primero (01 §4).
        municipio.lng,
        municipio.lat,
      ],
    );
  }
}
