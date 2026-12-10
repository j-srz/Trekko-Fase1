/**
 * Trazos de rutas e itinerarios (OLA-3-B3, móvil).
 *
 * Valhalla devuelve `shape` como polyline con precisión 1e-6 (precision 6), no
 * 1e-5 como el formato clásico de Google. El núcleo no exporta un decodificador
 * y el cliente no puede importar `apps/api`, así que esta copia pura vive en el
 * service del móvil (decisión OLA3B3-M03). Sin dependencias nativas ni red.
 */

/** Precisión de las polylines que guarda el worker de traslados. */
export const PRECISION_VALHALLA = 6;

/** Punto listo para `react-native-maps` (`Polyline.coordinates`). */
export interface PuntoTrazado {
  latitude: number;
  longitude: number;
}

/** Coordenadas de un POI en la caché local. */
export interface CoordenadaPoi {
  lat: number;
  lng: number;
}

/** Parada mínima para decidir el trazo del tramo anterior. */
export interface ParadaTrazado {
  poiId: string;
  /** Polyline del par anterior; `null`/ausente en la primera o sin worker. */
  polyline?: string | null;
  /** Coordenadas embebidas (rutas resueltas con la caché de POIs). */
  lat?: number;
  lng?: number;
}

/** Un tramo dibujable: polyline real o línea recta de respaldo. */
export interface SegmentoTrazado {
  puntos: PuntoTrazado[];
  /** `true` si el segmento es la línea recta entre dos paradas. */
  estimado: boolean;
}

function leerValor(
  codificada: string,
  indiceInicial: number,
): { valor: number; siguiente: number } {
  let resultado = 0;
  let desplazamiento = 0;
  let indice = indiceInicial;

  for (;;) {
    if (indice >= codificada.length) {
      throw new Error('Polyline truncada: falta un carácter de continuación.');
    }
    const codigo = codificada.charCodeAt(indice);
    indice += 1;
    const bloque = codigo - 63;
    resultado |= (bloque & 0x1f) << desplazamiento;
    desplazamiento += 5;

    if (bloque < 0x20) {
      break;
    }
    if (desplazamiento > 30) {
      throw new Error('Polyline inválida: valor demasiado largo.');
    }
  }

  // Zigzag: el bit menos significativo indica el signo.
  const valor = resultado % 2 === 1 ? ~(resultado >> 1) : resultado >> 1;
  return { valor, siguiente: indice };
}

/** Decodifica una polyline a coordenadas WGS84 listas para el mapa. */
export function decodificarPolyline(
  codificada: string,
  precision = PRECISION_VALHALLA,
): PuntoTrazado[] {
  if (codificada.length === 0) {
    return [];
  }
  if (!Number.isInteger(precision) || precision < 0 || precision > 10) {
    throw new Error(`Precisión de polyline inválida: ${precision}`);
  }

  const factor = 10 ** precision;
  const puntos: PuntoTrazado[] = [];
  let indice = 0;
  let lat = 0;
  let lng = 0;

  while (indice < codificada.length) {
    const deltaLat = leerValor(codificada, indice);
    const deltaLng = leerValor(codificada, deltaLat.siguiente);
    indice = deltaLng.siguiente;
    lat += deltaLat.valor;
    lng += deltaLng.valor;
    puntos.push({ latitude: lat / factor, longitude: lng / factor });
  }

  return puntos;
}

function puntoDe(
  parada: ParadaTrazado,
  coordenadas: Readonly<Record<string, CoordenadaPoi>>,
): PuntoTrazado | null {
  const interna = coordenadas[parada.poiId];
  const lat = parada.lat ?? interna?.lat;
  const lng = parada.lng ?? interna?.lng;
  if (
    lat === undefined ||
    lng === undefined ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

/**
 * Construye los tramos entre paradas consecutivas. Usa la polyline real del
 * par cuando existe y, si no, la línea recta entre las coordenadas disponibles.
 * No inventa puntos: los pares sin coordenadas se omiten.
 */
export function construirSegmentos(
  paradas: readonly ParadaTrazado[],
  coordenadas: Readonly<Record<string, CoordenadaPoi>> = {},
): SegmentoTrazado[] {
  const segmentos: SegmentoTrazado[] = [];

  for (let indice = 1; indice < paradas.length; indice += 1) {
    const anterior = paradas[indice - 1];
    const actual = paradas[indice];
    if (anterior === undefined || actual === undefined) {
      continue;
    }

    if (actual.polyline !== undefined && actual.polyline !== null) {
      try {
        const puntos = decodificarPolyline(actual.polyline);
        if (puntos.length >= 2) {
          segmentos.push({ puntos, estimado: false });
          continue;
        }
      } catch {
        // Polyline corrupta: se usa la línea recta si hay coordenadas.
      }
    }

    const desde = puntoDe(anterior, coordenadas);
    const hasta = puntoDe(actual, coordenadas);
    if (desde === null || hasta === null) {
      continue;
    }
    segmentos.push({ puntos: [desde, hasta], estimado: true });
  }

  return segmentos;
}
