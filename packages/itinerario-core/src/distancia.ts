/** Distancias geográficas compartidas por API y app (F0505-01). */

/** Radio medio terrestre en metros (IUGG), igual que `common/utils/geo.ts`. */
export const RADIO_TIERRA_M = 6_371_008.8;

const A_RADIANES = Math.PI / 180;

export interface PuntoGeografico {
  lat: number;
  lng: number;
}

/** Distancia haversine en metros entre dos puntos. */
export function haversineMetros(
  desde: PuntoGeografico,
  hasta: PuntoGeografico,
): number {
  const dLat = (hasta.lat - desde.lat) * A_RADIANES;
  const dLng = (hasta.lng - desde.lng) * A_RADIANES;
  const lat1 = desde.lat * A_RADIANES;
  const lat2 = hasta.lat * A_RADIANES;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Distancia haversine en kilómetros. */
export function haversineKm(
  desde: PuntoGeografico,
  hasta: PuntoGeografico,
): number {
  return haversineMetros(desde, hasta) / 1000;
}
