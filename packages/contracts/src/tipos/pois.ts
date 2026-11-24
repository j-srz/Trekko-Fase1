/** Payloads de catálogo y POIs (CONTRATO_API_REST §4.2). */
import { PuntoGeo } from './comunes';

/** Rango [apertura, cierre] en "HH:mm". "24:00" admite cierre de medianoche. */
export type RangoHorario = [string, string];

/**
 * Horario semanal. [] = cerrado ese día. 24 h = [["00:00","24:00"]].
 * `excepciones` indexa por fecha "YYYY-MM-DD".
 */
export interface Horario {
  lun: RangoHorario[];
  mar: RangoHorario[];
  mie: RangoHorario[];
  jue: RangoHorario[];
  vie: RangoHorario[];
  sab: RangoHorario[];
  dom: RangoHorario[];
  excepciones?: Record<string, RangoHorario[]>;
}

/** Categoría embebida en un POI. */
export interface CategoriaRef {
  id: number;
  slug: string;
  nombre: string;
}

/** Enlaces de contacto directo que la app abre con un toque. */
export interface EnlacesPoi {
  /** https://wa.me/… */
  whatsapp?: string;
  /** tel:… */
  llamada?: string;
}

/** POI tal como aparece en listados, búsquedas y el mapa. */
export interface PoiResumen {
  id: string;
  nombre: string;
  categoria: CategoriaRef;
  municipioId: number;
  ubicacion: PuntoGeo;
  costoPromedio: number;
  /** Solo cuando la consulta se hace desde una ubicación. */
  distanciaM?: number;
  abiertoAhora: boolean | null;
  destacado: boolean;
  puntuacionVisible: number | null;
  numResenas: number;
  enlaces: EnlacesPoi;
}

/**
 * Forma mínima de una reseña pública para Fase 1, donde PoiDetalle.resenas
 * siempre llega { total: 0, items: [] }. La forma completa se define en
 * BACK-08 (docs/DECISIONES.md, B0101-13).
 */
export interface ResenaPublica {
  id: string;
}

/** Datos de contacto completos de un POI. */
export interface ContactoPoi {
  telefono?: string;
  whatsapp?: string;
  sitioWeb?: string;
}

/** Negocio dueño de un POI, cuando existe. */
export interface NegocioRef {
  id: string;
  nombre: string;
  verificado: boolean;
}

/** GET /pois/:id */
export interface PoiDetalle extends PoiResumen {
  descripcion: string;
  direccion: string;
  horario: Horario;
  contacto: ContactoPoi;
  fotos: string[];
  duracionVisitaMin: number;
  puntoSeguro: boolean;
  negocio: NegocioRef | null;
  resenas: { total: number; items: ResenaPublica[] };
}
