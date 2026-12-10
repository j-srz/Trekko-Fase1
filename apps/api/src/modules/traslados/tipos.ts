/**
 * Tipos del módulo de traslados (OLA-3-B2).
 *
 * `perfil` usa los nombres de producto (`auto`, `caminando`, `bicicleta`) que
 * viajan en `traslado.perfil`; los `costing` de Valhalla son un detalle interno
 * del cliente. No se agregan tipos a `@trekko/contracts` en este bloque.
 */

/** Perfiles soportados por la matriz (spec §2, corrección C1). */
export const PERFILES_TRASLADO = ['auto', 'caminando', 'bicicleta'] as const;

export type PerfilTraslado = (typeof PERFILES_TRASLADO)[number];

/** Traducción perfil de producto → `costing` de Valhalla. */
export const COSTING_VALHALLA: Record<PerfilTraslado, string> = {
  auto: 'auto',
  caminando: 'pedestrian',
  bicicleta: 'bicycle',
};

/** Perfil del worker de trazos cuando no se pide otro (todos los itinerarios son en auto). */
export const PERFIL_POLYLINE_POR_DEFECTO: PerfilTraslado = 'auto';

export interface Coordenada {
  lat: number;
  lng: number;
}

/** Par dirigido sin perfil (lo que devuelve `v_traslados_faltantes`). */
export interface ParTraslado {
  origenId: string;
  destinoId: string;
}

export interface FilaMatriz {
  origenId: string;
  destinoId: string;
  perfil: PerfilTraslado;
  distanciaM: number;
  duracionS: number;
}

/** Lectura para el generador (OLA-3-B3): matriz + trazo opcional. */
export interface FilaTramo {
  origenId: string;
  destinoId: string;
  perfil: PerfilTraslado;
  distanciaM: number;
  duracionS: number;
  polyline: string | null;
}

export interface CoberturaPerfil {
  perfil: PerfilTraslado;
  /** Pares dirigidos esperados: POIs × (POIs - 1). */
  esperados: number;
  /** Filas vigentes con distancia calculada. */
  calculados: number;
  /** Pares que la vista reporta como faltantes (incluye obsoletos). */
  pendientes: number;
}

export interface ErrorTraslado {
  perfil: PerfilTraslado;
  origenId?: string;
  destinoId?: string;
  mensaje: string;
}

export interface ResultadoMatriz {
  perfiles: PerfilTraslado[];
  /** Pares escritos (insertados + actualizados) en esta ejecución. */
  escritos: number;
  errores: ErrorTraslado[];
}

export interface ResultadoPolylines {
  perfil: PerfilTraslado;
  trazos: number;
  pendientes: number;
  errores: ErrorTraslado[];
}

/** Ayuda para deduplicar pares dentro de una corrida del worker. */
export function clavePar(
  origenId: string,
  destinoId: string,
  perfil: PerfilTraslado,
): string {
  return `${perfil}:${origenId}:${destinoId}`;
}
