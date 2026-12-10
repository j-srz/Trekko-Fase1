import type { Coordenada } from '../tipos';

/**
 * Decodificador de polylines (formato Google/Valhalla) sin dependencias.
 *
 * Valhalla devuelve `trip.legs[].shape` con precisión 1e-6 (precision 6), no
 * 1e-5 como el formato clásico de Google. El orden de cada par es lat, lng
 * (al revés que GeoJSON). Un valor puede ocupar varios caracteres de 5 bits con
 * bit de continuación (0x20).
 */

/** Precisión de Valhalla (`shape` de `/route`). */
export const PRECISION_VALHALLA = 6;

function leerValor(
  codificada: string,
  indiceInicial: number,
): { valor: number; siguiente: number } {
  let resultado = 0;
  let desplazamiento = 0;
  let indice = indiceInicial;

  for (;;) {
    const codigo = codificada.charCodeAt(indice);
    if (Number.isNaN(codigo) || indice >= codificada.length) {
      throw new Error('Polyline truncada: falta un carácter de continuación.');
    }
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

  // Zigzag: el bit menos significativo indica signo.
  const valor = resultado % 2 === 1 ? ~(resultado >> 1) : resultado >> 1;
  return { valor, siguiente: indice };
}

/** Decodifica una polyline a coordenadas `{ lat, lng }` (WGS84). */
export function decodificarPolyline(
  codificada: string,
  precision = PRECISION_VALHALLA,
): Coordenada[] {
  if (codificada.length === 0) {
    return [];
  }
  if (!Number.isInteger(precision) || precision < 0 || precision > 10) {
    throw new Error(`Precisión de polyline inválida: ${precision}`);
  }

  const factor = 10 ** precision;
  const coordenadas: Coordenada[] = [];
  let indice = 0;
  let lat = 0;
  let lng = 0;

  while (indice < codificada.length) {
    const deltaLat = leerValor(codificada, indice);
    const deltaLng = leerValor(codificada, deltaLat.siguiente);
    indice = deltaLng.siguiente;
    lat += deltaLat.valor;
    lng += deltaLng.valor;
    coordenadas.push({ lat: lat / factor, lng: lng / factor });
  }

  return coordenadas;
}

function codificarValor(valor: number): string {
  let zigzag = valor < 0 ? ~(valor << 1) : valor << 1;
  let salida = '';
  while (zigzag >= 0x20) {
    salida += String.fromCharCode((0x20 | (zigzag & 0x1f)) + 63);
    zigzag >>= 5;
  }
  salida += String.fromCharCode(zigzag + 63);
  return salida;
}

/**
 * Codifica coordenadas con la misma precisión de Valhalla. Se usa para unir
 * los tramos de una ruta en una sola polyline almacenable (el `shape` de cada
 * leg empieza en cero).
 */
export function codificarPolyline(
  coordenadas: readonly Coordenada[],
  precision = PRECISION_VALHALLA,
): string {
  const factor = 10 ** precision;
  let ultimaLat = 0;
  let ultimaLng = 0;
  let salida = '';

  for (const coordenada of coordenadas) {
    const lat = Math.round(coordenada.lat * factor);
    const lng = Math.round(coordenada.lng * factor);
    salida += codificarValor(lat - ultimaLat);
    salida += codificarValor(lng - ultimaLng);
    ultimaLat = lat;
    ultimaLng = lng;
  }

  return salida;
}

/**
 * WKT `LINESTRING(lng lat, …)` para `traslado.ruta geometry(LineString,4326)`.
 * PostGIS espera longitud antes que latitud. Devuelve `null` si no hay trazo
 * válido (menos de dos puntos), para no inventar geometrías degeneradas.
 */
export function construirWktLineString(
  coordenadas: readonly Coordenada[],
): string | null {
  if (coordenadas.length < 2) {
    return null;
  }
  const puntos = coordenadas
    .map((punto) => `${punto.lng} ${punto.lat}`)
    .join(', ');
  return `LINESTRING(${puntos})`;
}
