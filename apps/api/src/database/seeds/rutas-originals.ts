import type { EntityManager } from 'typeorm';

import { haversineMetros } from '../../common/utils/geo';
import { crearConfiguracion } from '../../config/configuration';
import { CORREO_SISTEMA } from './usuarios';

/**
 * DB-04 — Trekko Originals (§5 tarea 2) con el catálogo ampliado (CAT-01).
 *
 * Dos rutas `tipo='original'`, `estado='publicada'`, autoría del usuario
 * `sistema`, 3 paradas cada una sobre lugares del MISMO municipio.
 * `costo_estimado` y `duracion_min` se calculan con la regla de BACK-04:
 * suma de costos de las paradas + traslados entre paradas consecutivas
 * (el traslado de ida desde el punto de partida no se cuenta).
 *
 * Idempotente: si ya existe una ruta del sistema con el mismo título, no se
 * tocan sus paradas; solo se actualiza la descripción.
 */

/**
 * Parámetros del motor de itinerarios (D-05). BACK-04 los toma de
 * `ConfigService`; el seed los resuelve con `crearConfiguracion()`, la misma
 * fuente que el API (decisión BACK04-07).
 */
export interface ParametrosCalculoRuta {
  tarifaKm: number;
  velocidadKmh: number;
  factorRuta: number;
}

export interface RutaOriginalSeed {
  titulo: string;
  descripcion: string;
  /** Clave de `municipio` (DB-03: `aguascalientes`, `calvillo`, …). */
  municipioClave: string;
  /** Nombres exactos de POIs del mismo municipio, en orden. */
  paradas: readonly string[];
}

export interface ResultadoRutasOriginals {
  insertadas: number;
  existentes: number;
  total: number;
}

/**
 * Rutas curadas con tres paradas reales del catálogo de cada municipio
 * (Aguascalientes y Calvillo).
 */
export const RUTAS_ORIGINALS: readonly RutaOriginalSeed[] = [
  {
    titulo: 'Trekko Originals: Centro de Aguascalientes',
    descripcion:
      'Ruta curada para conocer el centro: la Catedral, el Mercado Terán y el Jardín de San Marcos.',
    municipioClave: 'aguascalientes',
    paradas: [
      'Catedral de Aguascalientes',
      'Mercado Terán',
      'Jardín de San Marcos',
    ],
  },
  {
    titulo: 'Trekko Originals: Sabores de Calvillo',
    descripcion:
      'Parroquia, Museo de la Guayaba y la Presa de Malpaso: historia, dulces típicos y paisaje en Calvillo.',
    municipioClave: 'calvillo',
    paradas: [
      'Parroquia de Nuestra Señora de Guadalupe',
      'Museo de la Guayaba',
      'Presa de Malpaso',
    ],
  },
];

interface FilaPoi {
  id: string;
  nombre: string;
  costo: number;
  duracion_visita_min: number;
  lat: number;
  lng: number;
}

interface CalculoTotales {
  costoEstimado: number;
  duracionMin: number;
}

function redondearCentavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Regla de BACK-04: `costo = Σ costo POIs + Σ(km × tarifaKm)` y
 * `duración = Σ duracionVisita + Σ(km ÷ velocidadKmh × 60)`, con
 * `km = haversine × factorRuta` entre paradas consecutivas.
 */
export function calcularTotalesRuta(
  paradas: readonly FilaPoi[],
  parametros: ParametrosCalculoRuta,
): CalculoTotales {
  const { tarifaKm, velocidadKmh, factorRuta } = parametros;
  let costo = 0;
  let duracion = 0;
  let kmTotales = 0;

  paradas.forEach((parada, indice) => {
    costo += parada.costo;
    duracion += parada.duracion_visita_min;

    const anterior = paradas[indice - 1];
    if (anterior) {
      kmTotales +=
        (haversineMetros(
          { lat: anterior.lat, lng: anterior.lng },
          { lat: parada.lat, lng: parada.lng },
        ) /
          1000) *
        factorRuta;
    }
  });

  return {
    costoEstimado: redondearCentavos(costo + kmTotales * tarifaKm),
    // Se redondea a minutos enteros; `duracion_min` es integer en la tabla.
    duracionMin: Math.round(duracion + (kmTotales / velocidadKmh) * 60),
  };
}

async function buscarSistema(manager: EntityManager): Promise<string> {
  const filas = await manager.query<Array<{ id: string }>>(
    'SELECT id FROM usuario WHERE correo = $1',
    [CORREO_SISTEMA],
  );
  const id = filas[0]?.id;
  if (!id) {
    throw new Error(
      `No existe el usuario de sistema (${CORREO_SISTEMA}). Las rutas Originals solo pueden ser del sistema: ejecuta el seed de DB-03 y vuelve a intentarlo.`,
    );
  }
  return id;
}

async function cargarParadas(
  manager: EntityManager,
  municipioId: number,
  ruta: RutaOriginalSeed,
): Promise<FilaPoi[]> {
  const filas = await manager.query<FilaPoi[]>(
    `
      SELECT
        p.id,
        p.nombre,
        p.costo_promedio::float8 AS costo,
        p.duracion_visita_min,
        ST_Y(p.ubicacion) AS lat,
        ST_X(p.ubicacion) AS lng
      FROM poi p
      WHERE p.municipio_id = $1
        AND p.nombre = ANY($2::text[])
    `,
    [municipioId, ruta.paradas],
  );

  const porNombre = new Map(filas.map((fila) => [fila.nombre, fila]));
  const ordenadas: FilaPoi[] = [];
  const faltantes: string[] = [];

  for (const nombre of ruta.paradas) {
    const fila = porNombre.get(nombre);
    if (fila) {
      ordenadas.push(fila);
    } else {
      faltantes.push(nombre);
    }
  }

  if (faltantes.length > 0) {
    throw new Error(
      `La ruta "${ruta.titulo}" necesita POIs de ${ruta.municipioClave} que no existen: ${faltantes.join(
        ', ',
      )}. Ejecuta el seed de DB-03 antes que el de rutas.`,
    );
  }

  return ordenadas;
}

/**
 * Siembra las rutas Originals. Se ejecuta dentro de la transacción del seed
 * (municipios → categorías → usuarios → POIs → rutas), así que los POIs y el
 * usuario `sistema` ya existen.
 */
export async function sembrarRutasOriginals(
  manager: EntityManager,
  rutas: readonly RutaOriginalSeed[] = RUTAS_ORIGINALS,
  parametros: ParametrosCalculoRuta = crearConfiguracion().itinerario,
): Promise<ResultadoRutasOriginals> {
  const sistemaId = await buscarSistema(manager);

  let insertadas = 0;
  let existentes = 0;

  for (const ruta of rutas) {
    const yaExiste = await manager.query<Array<{ id: string }>>(
      'SELECT id FROM ruta WHERE autor_id = $1 AND titulo = $2',
      [sistemaId, ruta.titulo],
    );

    if (yaExiste.length > 0) {
      // Las rutas ya sembradas conservan sus paradas, pero la descripción se
      // actualiza para no dejar textos de la etapa demo.
      const existenteId = yaExiste[0]?.id;
      if (existenteId) {
        await manager.query('UPDATE ruta SET descripcion = $2 WHERE id = $1', [
          existenteId,
          ruta.descripcion,
        ]);
      }
      existentes += 1;
      continue;
    }

    const municipio = await manager.query<Array<{ id: number }>>(
      'SELECT id FROM municipio WHERE clave = $1',
      [ruta.municipioClave],
    );
    const municipioId = municipio[0]?.id;
    if (municipioId === undefined) {
      throw new Error(
        `No existe el municipio "${ruta.municipioClave}" para la ruta "${ruta.titulo}".`,
      );
    }

    const paradas = await cargarParadas(manager, municipioId, ruta);
    const { costoEstimado, duracionMin } = calcularTotalesRuta(
      paradas,
      parametros,
    );

    const creada = await manager.query<Array<{ id: string }>>(
      `
        INSERT INTO ruta (
          autor_id, tipo, estado, titulo, descripcion, municipio_id,
          costo_estimado, duracion_min, publicada_en
        )
        VALUES ($1, 'original', 'publicada', $2, $3, $4, $5, $6, now())
        RETURNING id
      `,
      [sistemaId, ruta.titulo, ruta.descripcion, municipioId, costoEstimado, duracionMin],
    );
    const rutaId = creada[0]?.id;
    if (!rutaId) {
      throw new Error(`No se pudo crear la ruta "${ruta.titulo}".`);
    }

    for (const [indice, parada] of paradas.entries()) {
      await manager.query(
        `
          INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
          VALUES ($1, $2, $3, $4)
        `,
        [rutaId, parada.id, indice + 1, parada.duracion_visita_min],
      );
    }

    insertadas += 1;
  }

  return { insertadas, existentes, total: rutas.length };
}
