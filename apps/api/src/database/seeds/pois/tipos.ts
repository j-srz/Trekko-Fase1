/**
 * Tipos del catálogo de lugares de Fase 1 (sustituye a `pois-demo.ts`).
 *
 * El seed genera ~100 lugares por municipio con datos verosímiles y fotos
 * públicas. No se marca ningún registro como «demo»: `verificado_en_campo`
 * sigue en `false` porque el equipo no ha visitado cada sitio.
 */

export type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';
export type RangoHorario = [string, string];
export type Horario = Record<DiaSemana, RangoHorario[]>;

export type CategoriaSlug =
  | 'restaurante'
  | 'hospedaje'
  | 'artesania'
  | 'atractivo'
  | 'aventura'
  | 'guia';

/** Lugar curado con nombre reconocible del municipio. */
export interface LugarCurado {
  nombre: string;
  categoriaSlug: CategoriaSlug;
  descripcion: string;
  costoPromedio?: number;
  duracionVisitaMin?: number;
}

/** Datos locales que alimentan los nombres y descripciones generados. */
export interface PerfilMunicipio {
  clave: string;
  nombre: string;
  /** Barrios, colonias y comunidades del municipio. */
  barrios: readonly string[];
  /** Sabores o platillos típicos. */
  sabores: readonly string[];
  /** Oficios y productos artesanales. */
  oficios: readonly string[];
  /** Paisajes y entornos para actividades al aire libre. */
  paisajes: readonly string[];
  /** Nombres locales para guías y anfitriones. */
  nombres: readonly string[];
  calles: readonly string[];
  /** Lugares con nombre reconocible que abren el catálogo. */
  lugares: readonly LugarCurado[];
}

/** Fila lista para insertar en `poi`. */
export interface PoiSemilla {
  nombre: string;
  descripcion: string;
  categoriaSlug: CategoriaSlug;
  municipioClave: string;
  lat: number;
  lng: number;
  direccion: string;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  fotos: string[];
  contacto: Record<string, string>;
  destacado: boolean;
  puntoSeguro: boolean;
  calificacionPromedio: number | null;
  numResenas: number;
  puntuacionVisible: number | null;
  verificadoEnCampo: boolean;
}

export interface ResultadoPois {
  insertados: number;
  existentes: number;
  total: number;
}
