import type { EntityManager } from 'typeorm';

import { haversineMetros } from '../../common/utils/geo';
import { CORREO_SISTEMA } from './usuarios';

/**
 * DB-04 — Trekko Originals (§5 tarea 2).
 *
 * Dos rutas `tipo='original'`, `estado='publicada'`, autoría del usuario
 * `sistema`, 3 paradas cada una sobre POIs `[DEMO]` del MISMO municipio.
 * `costo_estimado` y `duracion_min` se calculan con la regla de BACK-04:
 * suma de costos de las paradas + traslados entre paradas consecutivas
 * (el traslado de ida desde el punto de partida no se cuenta).
 *
 * Idempotente: si ya existe una ruta del sistema con el mismo título, no se
 * toca (ni se recalculan sus paradas).
 */

/**
 * Parámetros de BACK-04 (`ITINERARIO_*`, D-05) que aún no existen como
 * `ConfigService`. `tarifaKm` y `velocidadKmh` son los únicos valores
 * documentados (caso Tabla 27 de BACK-04 §5.2); `factorRuta` no tiene valor
 * por defecto en ninguna fuente, así que se usa 1 (km efectivos = haversine).
 * BACK-04 los moverá a configuración y este seed deberá leerlos de ahí.
 */
export const TARIFA_KM_MXN = 5;
export const VELOCIDAD_KMH = 40;
export const FACTOR_RUTA = 1;

export interface RutaOriginalSeed {
  titulo: string;
  descripcion: string;
  /** Clave de `municipio` (DB-03: `aguascalientes`, `calvillo`, …). */
  municipioClave: string;
  /** Nombres exactos de POIs `[DEMO]` del mismo municipio, en orden. */
  paradas: readonly string[];
}

export interface ResultadoRutasOriginals {
  insertadas: number;
  existentes: number;
  total: number;
}

/**
 * Solo Aguascalientes y Calvillo tienen 3 POIs `[DEMO]` en el mismo municipio
 * (decisión DB04-02): la spec pide 2–3 rutas de 3–4 paradas, así que se
 * siembran dos rutas de tres paradas en lugar de inventar POIs.
 */
export const RUTAS_ORIGINALS: readonly RutaOriginalSeed[] = [
  {
    titulo: 'Trekko Originals: Centro de Aguascalientes',
    descripcion:
      'Ruta curada para conocer el centro: comida regional, artesanías y descanso en el mismo barrio.',
    municipioClave: 'aguascalientes',
    paradas: [
      '[DEMO] Restaurante La Plaza',
      '[DEMO] Taller de Artesanías',
      '[DEMO] Hotel Centro',
    ],
  },
  {
    titulo: 'Trekko Originals: Sabores de Calvillo',
    descripcion:
      'Mirador, dulces típicos de guayaba y recorrido por una destilería ficticia, todo en Calvillo.',
    municipioClave: 'calvillo',
    paradas: [
      '[DEMO] Mirador del Cristo',
      '[DEMO] Dulcería La Guayaba',
      '[DEMO] Ruta del Mezcal',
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
  tarifaKm: number = TARIFA_KM_MXN,
  velocidadKmh: number = VELOCIDAD_KMH,
  factorRuta: number = FACTOR_RUTA,
): CalculoTotales {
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
    const { costoEstimado, duracionMin } = calcularTotalesRuta(paradas);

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
