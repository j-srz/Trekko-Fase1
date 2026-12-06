import type { MunicipioSeed } from '../municipios';
import { PERFILES_MUNICIPIOS } from './perfiles';
import type {
  CategoriaSlug,
  Horario,
  LugarCurado,
  PerfilMunicipio,
  PoiSemilla,
  RangoHorario,
} from './tipos';

/** Lugares por municipio (≈100, decisión CAT-01). */
export const TOTAL_POIS_POR_MUNICIPIO = 100;

const CATEGORIAS: readonly CategoriaSlug[] = [
  'atractivo',
  'restaurante',
  'artesania',
  'aventura',
  'hospedaje',
  'guia',
];

const PREFIJOS: Record<CategoriaSlug, readonly string[]> = {
  restaurante: ['Fonda', 'Cocina tradicional', 'Café', 'Antojitos', 'Parrilla', 'Comedor'],
  hospedaje: ['Posada', 'Hotel', 'Casa de huéspedes', 'Cabañas', 'Hostal', 'Hospedaje'],
  artesania: ['Taller', 'Mercado', 'Tienda', 'Dulcería', 'Casa del artesano', 'Bazar'],
  atractivo: ['Mirador', 'Jardín', 'Plaza', 'Templo', 'Museo', 'Casa de cultura'],
  aventura: ['Ruta', 'Sendero', 'Paseo', 'Balneario', 'Parque', 'Aventura'],
  guia: ['Guía local', 'Recorrido guiado', 'Tours', 'Experiencia', 'Ruta con guía', 'Paseo guiado'],
};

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

const HORARIO_RESTAURANTE: Horario = {
  lun: [['13:00', '22:00']],
  mar: CERRADO,
  mie: [['13:00', '22:00']],
  jue: [['13:00', '22:00']],
  vie: [['13:00', '23:00']],
  sab: [['12:00', '23:00']],
  dom: [['12:00', '18:00']],
};

const HORARIO_CAFE: Horario = {
  lun: [['08:00', '21:00']],
  mar: [['08:00', '21:00']],
  mie: [['08:00', '21:00']],
  jue: [['08:00', '21:00']],
  vie: [['08:00', '22:00']],
  sab: [['08:00', '22:00']],
  dom: [['09:00', '15:00']],
};

const HORARIO_COMERCIO: Horario = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '19:00']],
  sab: [['09:00', '14:00']],
  dom: CERRADO,
};

const HORARIO_MUSEO: Horario = {
  lun: CERRADO,
  mar: [['10:00', '17:00']],
  mie: [['10:00', '17:00']],
  jue: [['10:00', '17:00']],
  vie: [['10:00', '17:00']],
  sab: [['10:00', '15:00']],
  dom: [['10:00', '15:00']],
};

const HORARIO_AVENTURA: Horario = {
  lun: [['08:00', '18:00']],
  mar: [['08:00', '18:00']],
  mie: [['08:00', '18:00']],
  jue: [['08:00', '18:00']],
  vie: [['08:00', '18:00']],
  sab: [['08:00', '18:00']],
  dom: [['08:00', '18:00']],
};

const HORARIO_GUIA: Horario = {
  lun: [['08:00', '17:00']],
  mar: [['08:00', '17:00']],
  mie: [['08:00', '17:00']],
  jue: [['08:00', '17:00']],
  vie: [['08:00', '17:00']],
  sab: [['08:00', '17:00']],
  dom: [['09:00', '15:00']],
};

const VALORES: Record<
  CategoriaSlug,
  { costoMin: number; costoMax: number; duracionMin: number; duracionMax: number }
> = {
  restaurante: { costoMin: 120, costoMax: 480, duracionMin: 45, duracionMax: 120 },
  hospedaje: { costoMin: 650, costoMax: 2400, duracionMin: 45, duracionMax: 75 },
  artesania: { costoMin: 40, costoMax: 380, duracionMin: 30, duracionMax: 75 },
  atractivo: { costoMin: 0, costoMax: 180, duracionMin: 45, duracionMax: 120 },
  aventura: { costoMin: 0, costoMax: 850, duracionMin: 90, duracionMax: 240 },
  guia: { costoMin: 150, costoMax: 650, duracionMin: 90, duracionMax: 240 },
};

function horarioDe(categoria: CategoriaSlug, indice: number): Horario {
  switch (categoria) {
    case 'restaurante':
      return indice % 3 === 0 ? HORARIO_CAFE : HORARIO_RESTAURANTE;
    case 'hospedaje':
      return HORARIO_24H;
    case 'artesania':
      return HORARIO_COMERCIO;
    case 'aventura':
      return HORARIO_AVENTURA;
    case 'guia':
      return HORARIO_GUIA;
    default:
      return indice % 2 === 0 ? HORARIO_24H : HORARIO_MUSEO;
  }
}

function elementosDe(
  perfil: PerfilMunicipio,
  categoria: CategoriaSlug,
): readonly string[] {
  switch (categoria) {
    case 'restaurante':
    case 'hospedaje':
      return perfil.barrios;
    case 'artesania':
      return perfil.oficios;
    case 'aventura':
      return perfil.paisajes;
    case 'guia':
      return perfil.nombres;
    default:
      return [...perfil.barrios, ...perfil.paisajes];
  }
}

/** Une prefijo y elemento con una preposición natural para cada categoría. */
function nombreGenerado(
  categoria: CategoriaSlug,
  prefijo: string,
  elemento: string,
): string {
  const limpio = elemento.replace(/^Barrio de /i, '').replace(/^Barrio del /i, '');
  switch (categoria) {
    case 'artesania':
      return `${prefijo} de ${elemento}`;
    case 'guia':
      return `${prefijo} ${elemento}`;
    case 'atractivo':
    case 'aventura':
    case 'hospedaje':
    case 'restaurante':
    default:
      return `${prefijo} en ${limpio}`;
  }
}

function descripcionGenerada(
  categoria: CategoriaSlug,
  elemento: string,
  perfil: PerfilMunicipio,
): string {
  switch (categoria) {
    case 'restaurante':
      return `Cocina casera de ${perfil.nombre}; especialidad en sabores de la región y atención familiar.`;
    case 'hospedaje':
      return `Hospedaje en ${elemento}, ${perfil.nombre}, con servicios básicos para descansar.`;
    case 'artesania':
      return `Taller y venta de ${elemento.toLowerCase()} elaborado por artesanos de ${perfil.nombre}.`;
    case 'aventura':
      return `Actividad al aire libre en ${elemento}, ${perfil.nombre}; lleva calzado cómodo y agua.`;
    case 'guia':
      return `Recorrido con guía local por ${perfil.nombre}; ideal para conocer la historia y las costumbres del lugar.`;
    case 'atractivo':
    default:
      return `Punto de interés en ${elemento}, ${perfil.nombre}; ideal para recorrer con calma y tomar fotografías.`;
  }
}

function redondear(valor: number, paso: number): number {
  return Math.round(valor / paso) * paso;
}

function valorDeterminista(
  indice: number,
  semilla: number,
  minimo: number,
  maximo: number,
  paso: number,
): number {
  const fraccion = ((indice * semilla + 7) % 19) / 18;
  return redondear(minimo + (maximo - minimo) * fraccion, paso);
}

function fotosDe(clave: string, indice: number): string[] {
  return [
    `https://picsum.photos/seed/trekko-${clave}-${indice}/800/600`,
    `https://picsum.photos/seed/trekko-${clave}-${indice}-b/800/600`,
  ];
}

function ubicacionDe(
  centro: { lat: number; lng: number },
  indice: number,
): { lat: number; lng: number } {
  // Espiral determinista de ~0.004° a ~0.028° alrededor del centroide.
  const radio = 0.004 + (indice / TOTAL_POIS_POR_MUNICIPIO) * 0.024;
  // Fase 0.5 para que ningún punto caiga exactamente sobre un eje (dLat/dLng 0).
  const angulo = (indice + 0.5) * 2.399963;
  const lat = centro.lat + radio * Math.cos(angulo);
  const lng =
    centro.lng +
    (radio * Math.sin(angulo)) / Math.max(Math.cos((centro.lat * Math.PI) / 180), 0.2);
  return {
    lat: Number(lat.toFixed(7)),
    lng: Number(lng.toFixed(7)),
  };
}

interface DatosLocales {
  categoriaSlug: CategoriaSlug;
  descripcion: string;
  costoPromedio?: number;
  duracionVisitaMin?: number;
}

function aSemilla(
  perfil: PerfilMunicipio,
  centro: { lat: number; lng: number },
  indice: number,
  datos: DatosLocales,
): PoiSemilla {
  const valores = VALORES[datos.categoriaSlug];
  const ubicacion = ubicacionDe(centro, indice);
  const costo =
    datos.costoPromedio ??
    valorDeterminista(indice, 37, valores.costoMin, valores.costoMax, 10);
  const duracion =
    datos.duracionVisitaMin ??
    valorDeterminista(indice, 23, valores.duracionMin, valores.duracionMax, 15);
  const calificacion = Number((3.8 + (((indice * 13 + 5) % 12) / 10)).toFixed(1));

  return {
    nombre: '',
    descripcion: datos.descripcion,
    categoriaSlug: datos.categoriaSlug,
    municipioClave: perfil.clave,
    ...ubicacion,
    direccion: `${perfil.calles[indice % perfil.calles.length]} ${
      100 + ((indice * 53) % 850)
    }, ${perfil.barrios[indice % perfil.barrios.length]}, ${perfil.nombre}`,
    costoPromedio: costo,
    duracionVisitaMin: duracion,
    horario: horarioDe(datos.categoriaSlug, indice),
    fotos: fotosDe(perfil.clave, indice),
    contacto: {},
    destacado: indice < 6 || indice % 17 === 0,
    puntoSeguro: indice % 13 === 0,
    calificacionPromedio: calificacion,
    numResenas: 5 + ((indice * 29) % 240),
    puntuacionVisible: calificacion,
    verificadoEnCampo: false,
  };
}

function aDatosCurados(lugar: LugarCurado): DatosLocales {
  return {
    categoriaSlug: lugar.categoriaSlug,
    descripcion: lugar.descripcion,
    costoPromedio: lugar.costoPromedio,
    duracionVisitaMin: lugar.duracionVisitaMin,
  };
}

/** Genera exactamente 100 lugares para un municipio. */
export function construirPoisMunicipio(
  perfil: PerfilMunicipio,
  centro: { lat: number; lng: number },
): PoiSemilla[] {
  const usados = new Set<string>();
  const pois: PoiSemilla[] = [];

  // 1) Lugares con nombre reconocible del municipio.
  for (const lugar of perfil.lugares) {
    if (usados.has(lugar.nombre)) {
      continue;
    }
    usados.add(lugar.nombre);
    const semilla = aSemilla(perfil, centro, pois.length, aDatosCurados(lugar));
    pois.push({ ...semilla, nombre: lugar.nombre });
  }

  // 2) Relleno verosímil hasta completar 100, rotando categorías y barrios.
  let indice = 0;
  while (pois.length < TOTAL_POIS_POR_MUNICIPIO && indice < 5000) {
    const categoria = CATEGORIAS[indice % CATEGORIAS.length];
    const elementos = elementosDe(perfil, categoria);
    const prefijo = PREFIJOS[categoria][Math.floor(indice / CATEGORIAS.length) % PREFIJOS[categoria].length];
    const elemento = elementos[indice % elementos.length];
    const nombre = nombreGenerado(categoria, prefijo, elemento);

    if (!usados.has(nombre)) {
      usados.add(nombre);
      const semilla = aSemilla(perfil, centro, pois.length, {
        categoriaSlug: categoria,
        descripcion: descripcionGenerada(categoria, elemento, perfil),
      });
      pois.push({ ...semilla, nombre });
    }
    indice += 1;
  }

  if (pois.length !== TOTAL_POIS_POR_MUNICIPIO) {
    throw new Error(
      `No se pudieron generar ${TOTAL_POIS_POR_MUNICIPIO} lugares para ${perfil.nombre}; se generaron ${pois.length}.`,
    );
  }

  return pois.slice(0, TOTAL_POIS_POR_MUNICIPIO);
}

/** Construye el catálogo completo (~500 POIs) a partir de los centroides. */
export function construirPoisF1(
  municipios: readonly MunicipioSeed[],
): PoiSemilla[] {
  const porClave = new Map(municipios.map((municipio) => [municipio.clave, municipio]));

  return PERFILES_MUNICIPIOS.flatMap((perfil) => {
    const centro = porClave.get(perfil.clave);
    if (!centro) {
      throw new Error(`No hay centroide para el municipio "${perfil.clave}".`);
    }
    return construirPoisMunicipio(perfil, { lat: centro.lat, lng: centro.lng });
  });
}
