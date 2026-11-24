import type { EntityManager } from 'typeorm';
import type { MunicipioSeed } from './municipios';

/**
 * DB-03 — 12 POIs demo (§4).
 *
 * IMPORTANTE: las coordenadas de estos POIs son **desplazamientos sintéticos**
 * fijos de hasta ±0.01° respecto del centroide oficial de INEGI de cada
 * municipio. NO son la ubicación real de ningún establecimiento ni de un POI
 * existente: solo permiten probar cercanía, mapas e itinerarios mientras
 * BACK-05 carga los ≥ 300 POIs reales. Todos llevan el prefijo `[DEMO]` y
 * `verificado_en_campo = false` para que sean identificables en la app.
 */

export type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';
export type RangoHorario = [string, string];
export type Horario = Record<DiaSemana, RangoHorario[]>;

export interface PoiDemo {
  nombre: string;
  descripcion: string;
  categoriaSlug: string;
  municipioClave: string;
  /** Desplazamiento sintético en grados respecto del centroide del municipio. */
  dLat: number;
  dLng: number;
  direccion: string;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
}

export interface ResultadoPoisDemo {
  insertados: number;
  existentes: number;
  total: number;
}

/** Contacto único de prueba exigido por la spec (nunca un número real). */
const CONTACTO_DEMO = { telefono: '+520000000000', whatsapp: '+520000000000' } as const;

const ABIERTO_24H: RangoHorario[] = [['00:00', '24:00']];
const CERRADO: RangoHorario[] = [];

const HORARIO_24H: Horario = {
  lun: ABIERTO_24H,
  mar: ABIERTO_24H,
  mie: ABIERTO_24H,
  jue: ABIERTO_24H,
  vie: ABIERTO_24H,
  sab: ABIERTO_24H,
  dom: ABIERTO_24H,
};

/** Comercio de pueblo: cierra domingo (caso exigido por la spec). */
const HORARIO_COMERCIO: Horario = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '19:00']],
  sab: [['09:00', '14:00']],
  dom: CERRADO,
};

/** Restaurante: descansa los martes y abre domingo al mediodía. */
const HORARIO_RESTAURANTE: Horario = {
  lun: [['13:00', '22:00']],
  mar: CERRADO,
  mie: [['13:00', '22:00']],
  jue: [['13:00', '22:00']],
  vie: [['13:00', '23:00']],
  sab: [['12:00', '23:00']],
  dom: [['12:00', '18:00']],
};

/** Atractivo con horario de oficina y cierre domingo. */
const HORARIO_ATRACCION: Horario = {
  lun: [['10:00', '17:00']],
  mar: [['10:00', '17:00']],
  mie: [['10:00', '17:00']],
  jue: [['10:00', '17:00']],
  vie: [['10:00', '17:00']],
  sab: [['10:00', '15:00']],
  dom: CERRADO,
};

const DESCRIPCION_DEMO =
  'Dato ficticio para desarrollo y pruebas; no corresponde a un establecimiento real.';

export const POIS_DEMO: readonly PoiDemo[] = [
  // Aguascalientes (3)
  {
    nombre: '[DEMO] Restaurante La Plaza',
    descripcion: `${DESCRIPCION_DEMO} Cocina regional de prueba.`,
    categoriaSlug: 'restaurante',
    municipioClave: 'aguascalientes',
    dLat: 0.0062,
    dLng: -0.0048,
    direccion: 'Calle Demo 100, Centro',
    costoPromedio: 250,
    duracionVisitaMin: 90,
    horario: HORARIO_RESTAURANTE,
  },
  {
    nombre: '[DEMO] Hotel Centro',
    descripcion: `${DESCRIPCION_DEMO} Hospedaje con recepción abierta las 24 h.`,
    categoriaSlug: 'hospedaje',
    municipioClave: 'aguascalientes',
    dLat: -0.0071,
    dLng: 0.0055,
    direccion: 'Avenida Demo 250, Zona Centro',
    costoPromedio: 400,
    duracionVisitaMin: 60,
    horario: HORARIO_24H,
  },
  {
    nombre: '[DEMO] Taller de Artesanías',
    descripcion: `${DESCRIPCION_DEMO} Taller de textiles y barro.`,
    categoriaSlug: 'artesania',
    municipioClave: 'aguascalientes',
    dLat: 0.0034,
    dLng: 0.0089,
    direccion: 'Callejón Demo 12, Barrio Antiguo',
    costoPromedio: 150,
    duracionVisitaMin: 45,
    horario: HORARIO_COMERCIO,
  },
  // Calvillo (3)
  {
    nombre: '[DEMO] Dulcería La Guayaba',
    descripcion: `${DESCRIPCION_DEMO} Dulces típicos de guayaba.`,
    categoriaSlug: 'artesania',
    municipioClave: 'calvillo',
    dLat: 0.0051,
    dLng: 0.0063,
    direccion: 'Plaza Demo 4, Centro',
    costoPromedio: 80,
    duracionVisitaMin: 30,
    horario: HORARIO_COMERCIO,
  },
  {
    nombre: '[DEMO] Mirador del Cristo',
    descripcion: `${DESCRIPCION_DEMO} Mirador con vista al valle.`,
    categoriaSlug: 'atractivo',
    municipioClave: 'calvillo',
    dLat: -0.0048,
    dLng: -0.0072,
    direccion: 'Camino Demo s/n, Cerro Alto',
    costoPromedio: 0,
    duracionVisitaMin: 60,
    horario: HORARIO_ATRACCION,
  },
  {
    nombre: '[DEMO] Ruta del Mezcal',
    descripcion: `${DESCRIPCION_DEMO} Recorrido guiado por una destilería ficticia.`,
    categoriaSlug: 'aventura',
    municipioClave: 'calvillo',
    dLat: 0.0079,
    dLng: -0.0026,
    direccion: 'Carretera Demo km 3',
    costoPromedio: 300,
    duracionVisitaMin: 120,
    horario: HORARIO_ATRACCION,
  },
  // Real de Asientos (2)
  {
    nombre: '[DEMO] Mina Turística',
    descripcion: `${DESCRIPCION_DEMO} Visita subterránea de prueba.`,
    categoriaSlug: 'atractivo',
    municipioClave: 'real-de-asientos',
    dLat: -0.0064,
    dLng: 0.0041,
    direccion: 'Camino a la Mina Demo s/n',
    costoPromedio: 120,
    duracionVisitaMin: 90,
    horario: HORARIO_ATRACCION,
  },
  {
    nombre: '[DEMO] Fonda de Asientos',
    descripcion: `${DESCRIPCION_DEMO} Fonda con menú del día.`,
    categoriaSlug: 'restaurante',
    municipioClave: 'real-de-asientos',
    dLat: 0.0058,
    dLng: -0.0068,
    direccion: 'Calle Demo 8, Centro',
    costoPromedio: 200,
    duracionVisitaMin: 60,
    horario: HORARIO_RESTAURANTE,
  },
  // San José de Gracia (2)
  {
    nombre: '[DEMO] Presa y Mirador',
    descripcion: `${DESCRIPCION_DEMO} Punto panorámico junto a la presa.`,
    categoriaSlug: 'atractivo',
    municipioClave: 'san-jose-de-gracia',
    dLat: 0.0043,
    dLng: 0.0074,
    direccion: 'Malecón Demo s/n',
    costoPromedio: 0,
    duracionVisitaMin: 60,
    horario: HORARIO_24H,
  },
  {
    nombre: '[DEMO] Posada La Presa',
    descripcion: `${DESCRIPCION_DEMO} Posada rural de prueba.`,
    categoriaSlug: 'hospedaje',
    municipioClave: 'san-jose-de-gracia',
    dLat: -0.0057,
    dLng: -0.0039,
    direccion: 'Calle Demo 22, Centro',
    costoPromedio: 350,
    duracionVisitaMin: 60,
    horario: HORARIO_24H,
  },
  // Pabellón de Hidalgo (2)
  {
    nombre: '[DEMO] Guía Local Don Beto',
    descripcion: `${DESCRIPCION_DEMO} Guía ficticio para recorridos de medio día.`,
    categoriaSlug: 'guia',
    municipioClave: 'pabellon-de-hidalgo',
    dLat: -0.0046,
    dLng: 0.0052,
    direccion: 'Plaza Demo 1, Centro',
    costoPromedio: 250,
    duracionVisitaMin: 180,
    horario: HORARIO_COMERCIO,
  },
  {
    nombre: '[DEMO] Mercado de Artesanías',
    descripcion: `${DESCRIPCION_DEMO} Puestos de artesanía local.`,
    categoriaSlug: 'artesania',
    municipioClave: 'pabellon-de-hidalgo',
    dLat: 0.0061,
    dLng: -0.0075,
    direccion: 'Calle Mercado Demo 5',
    costoPromedio: 50,
    duracionVisitaMin: 40,
    horario: HORARIO_COMERCIO,
  },
];

function redondearCoordenada(valor: number): number {
  return Number(valor.toFixed(7));
}

async function exigirCatalogos(
  manager: EntityManager,
  pois: readonly PoiDemo[],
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
      'Los POIs demo referencian catálogos inexistentes. ' +
        `Categorías: [${categoriasFaltantes.join(', ')}]. ` +
        `Municipios: [${municipiosFaltantes.join(', ')}].`,
    );
  }
}

/**
 * Inserta los 12 POIs demo de forma idempotente. `poi` no tiene una clave
 * natural única en el DDL, así que la idempotencia se garantiza con
 * `WHERE NOT EXISTS` sobre el nombre `[DEMO] …` (decisión DB03-05).
 *
 * @param municipios municipios ya sembrados; de su centroide oficial de INEGI
 *   se derivan las coordenadas sintéticas de cada POI.
 */
export async function sembrarPoisDemo(
  manager: EntityManager,
  municipios: readonly MunicipioSeed[],
  pois: readonly PoiDemo[] = POIS_DEMO,
): Promise<ResultadoPoisDemo> {
  await exigirCatalogos(manager, pois);

  const centroides = new Map(municipios.map((municipio) => [municipio.clave, municipio]));

  let insertados = 0;
  for (const poi of pois) {
    const centroide = centroides.get(poi.municipioClave);
    if (!centroide) {
      throw new Error(`No hay centroide para el municipio "${poi.municipioClave}".`);
    }

    const lat = redondearCoordenada(centroide.lat + poi.dLat);
    const lng = redondearCoordenada(centroide.lng + poi.dLng);

    const filas = await manager.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id, ubicacion, direccion,
          costo_promedio, duracion_visita_min, horario, contacto,
          verificado_en_campo, activo
        )
        SELECT
          $1::varchar(150), $2, c.id, m.id,
          ST_SetSRID(ST_MakePoint($3, $4), 4326),
          $5, $6, $7, $8::jsonb, $9::jsonb,
          false, true
        FROM categoria c, municipio m
        WHERE c.slug = $10
          AND m.clave = $11
          AND NOT EXISTS (SELECT 1 FROM poi p WHERE p.nombre = $1::varchar(150))
        RETURNING id
      `,
      [
        poi.nombre,
        poi.descripcion,
        // PostGIS: longitud primero (01 §4).
        lng,
        lat,
        poi.direccion,
        poi.costoPromedio,
        poi.duracionVisitaMin,
        JSON.stringify(poi.horario),
        JSON.stringify(CONTACTO_DEMO),
        poi.categoriaSlug,
        poi.municipioClave,
      ],
    );

    if (filas.length > 0) {
      insertados += 1;
    }
  }

  return {
    insertados,
    existentes: pois.length - insertados,
    total: pois.length,
  };
}
