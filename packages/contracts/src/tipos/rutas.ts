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
 * Parada de una ruta ya creada. BACK-04 enriquece la forma mínima de BACK-01
 * con los datos que la ficha de ruta necesita sin N+1 (decisión BACK04-03).
 */
export interface RutaParada {
  poiId: string;
  orden: number;
  duracionVisitaMin: number;
  nombre: string;
  categoriaSlug: string;
  /** Costo de referencia del POI en MXN. */
  costoPromedio: number;
  /** Trazo del traslado desde la parada anterior; null en la primera. */
  polyline?: string | null;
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
  /** Autoría de rutas (OLA-2): ruta de la que se deriva, si aplica. */
  rutaOrigenId?: string | null;
  /** Versión de la ruta; una derivada empieza en la versión de la original + 1. */
  version?: number;
  esDerivada?: boolean;
  /** Texto visible de atribución (“Basada en la ruta de …”). */
  atribucion?: string | null;
}

/** POST /rutas/:id/copiar (E-19): crea un itinerario desde una ruta. */
export interface CopiarRutaPeticion {
  /** UUID v4 del cliente; reintentos con el mismo opId no duplican. */
  opId: string;
  /** YYYY-MM-DD del viaje que se está guardando. */
  fecha: string;
  /** HH:mm; por defecto "09:00". */
  horaInicio?: string;
  titulo?: string;
}

/** POST /rutas/:id/derivar (E-53). */
export interface DerivarRutaPeticion {
  /** Título de la ruta nueva; si falta se conserva el de la original. */
  titulo?: string;
}

/** Parada de una ruta derivada (misma forma que E-16). */
export interface RutaDerivada {
  id: string;
  rutaOrigenId: string;
  /** `version` de la ruta original + 1. */
  version: number;
  esDerivada: boolean;
  atribucion: string;
  titulo: string;
  paradas: ParadaRutaPeticion[];
}
