/**
 * Agrupación (clustering) de pines del mapa (FRONT-05 tarea 1).
 *
 * Algoritmo propio por rejilla geográfica: se divide la región visible en
 * `CELDAS_POR_EJE²` celdas y los POIs que caen en la misma celda se pintan como
 * un solo grupo. Es puro y determinista para poder probarlo sin `react-native-maps`
 * y sin añadir una librería nativa (decisión F0505-02).
 */
import type { PoiMapa } from '../types';

/** Celdas por eje con las que se construye la rejilla. */
export const CELDAS_POR_EJE = 8;

/** Región visible mínima que necesita la agrupación. */
export interface RegionAgrupacion {
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface GrupoPines {
  /** Identificador estable para `key` y pruebas. */
  id: string;
  lat: number;
  lng: number;
  pois: PoiMapa[];
}

function deltaValido(valor: number): number {
  return Number.isFinite(valor) && valor > 0 ? valor : 0.0001;
}

/**
 * Agrupa los pines por celda de la región. Un grupo de un solo POI se devuelve
 * igual (el componente decide si pinta pin normal o grupo).
 */
export function agruparPois(
  pois: readonly PoiMapa[],
  region: RegionAgrupacion,
  celdas: number = CELDAS_POR_EJE,
): GrupoPines[] {
  const divisiones = Number.isFinite(celdas) && celdas >= 1 ? Math.floor(celdas) : 1;
  const deltaLat = deltaValido(region.latitudeDelta) / divisiones;
  const deltaLng = deltaValido(region.longitudeDelta) / divisiones;

  const porCelda = new Map<string, PoiMapa[]>();

  for (const poi of pois) {
    if (
      !Number.isFinite(poi.ubicacion.lat) ||
      !Number.isFinite(poi.ubicacion.lng)
    ) {
      continue;
    }
    const fila = Math.floor(poi.ubicacion.lat / deltaLat);
    const columna = Math.floor(poi.ubicacion.lng / deltaLng);
    const clave = `${fila}:${columna}`;
    const existentes = porCelda.get(clave);
    if (existentes) {
      existentes.push(poi);
    } else {
      porCelda.set(clave, [poi]);
    }
  }

  const grupos: GrupoPines[] = [];

  for (const [clave, miembros] of porCelda) {
    let sumaLat = 0;
    let sumaLng = 0;
    for (const poi of miembros) {
      sumaLat += poi.ubicacion.lat;
      sumaLng += poi.ubicacion.lng;
    }

    grupos.push({
      id: miembros.length === 1 ? (miembros[0]?.id ?? clave) : `grupo-${clave}`,
      lat: sumaLat / miembros.length,
      lng: sumaLng / miembros.length,
      pois: miembros,
    });
  }

  return grupos.sort((a, b) => b.pois.length - a.pois.length || a.id.localeCompare(b.id));
}
