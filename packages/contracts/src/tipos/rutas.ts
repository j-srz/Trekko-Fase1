/** Payloads de rutas (CONTRATO_API_REST §4.4). */
import { EstadoRuta, TipoRuta } from '../enums';

/** Parada de una ruta al crearla (POST /rutas). */
export interface ParadaRutaPeticion {
  poiId: string;
  /** Consecutivo desde 1; sin repetir poiId. */
  orden: number;
  /** 5–480. */
  duracionVisitaMin: number;
}

/** POST /rutas (CreateRutaDto): 2–15 paradas. */
export interface CrearRutaPeticion {
  /** 3–120. */
  titulo: string;
  /** ≤ 1000. */
  descripcion?: string;
  municipioId: number;
  paradas: ParadaRutaPeticion[];
}

/**
 * Parada de una ruta ya creada. Forma mínima BACK-01; BACK-04 puede
 * enriquecerla (docs/DECISIONES.md, B0101-13).
 */
export interface RutaParada {
  poiId: string;
  orden: number;
  duracionVisitaMin: number;
}

/** Autor embebido de una ruta. */
export interface AutorRuta {
  id: string;
  nombre: string;
}

/** Ruta tal como se devuelve en GET /rutas y GET /rutas/:id. */
export interface Ruta {
  id: string;
  tipo: TipoRuta;
  estado: EstadoRuta;
  titulo: string;
  descripcion?: string;
  municipioId: number;
  autor: AutorRuta;
  costoEstimado: number;
  duracionMin: number;
  usos: number;
  paradas: RutaParada[];
  publicadaEn?: string;
}
