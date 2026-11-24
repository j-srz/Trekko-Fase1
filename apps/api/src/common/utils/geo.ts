import type { PuntoGeo } from '@trekko/contracts';

/** Radio medio terrestre en metros (IUGG). */
const RADIO_TIERRA_M = 6_371_008.8;
const A_RADIANES = Math.PI / 180;

/**
 * Distancia haversine en metros entre dos puntos.
 * Para consultas por radio en BD se usa `geography` (PostGIS), no esta función;
 * este helpers sirve para validaciones y cálculos en TS.
 */
export function haversineMetros(desde: PuntoGeo, hasta: PuntoGeo): number {
  const dLat = (hasta.lat - desde.lat) * A_RADIANES;
  const dLng = (hasta.lng - desde.lng) * A_RADIANES;
  const lat1 = desde.lat * A_RADIANES;
  const lat2 = hasta.lat * A_RADIANES;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Par (lng, lat) para `ST_MakePoint`: en PostGIS la longitud va PRIMERO
 * (01 §4). La firma es `puntoDesde(lat, lng)` para que el lado TS no se
 * confunda; el objeto devuelto mantiene lng primero para el SQL
 * parametrizado del repository.
 */
export function puntoDesde(
  lat: number,
  lng: number,
): { lng: number; lat: number } {
  return { lng, lat };
}
