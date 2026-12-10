/**
 * Contratos de reputación y aportes (E-31, E-52, E-57): check-in, reseña,
 * aporte, favorito y duración observada.
 */
import type { PuntoGeo } from './comunes';

/** POST /check-ins: creación online idempotente por `opId`. */
export interface CrearCheckInPeticion {
  /** UUID v4 del cliente; repetirlo devuelve el check-in existente. */
  opId: string;
  fichaId: string;
  metodo: string;
  ubicacion?: PuntoGeo;
  precisionM?: number;
  distanciaM?: number;
  duracionMin?: number;
  /** ISO 8601; por defecto, el instante del servidor. */
  fecha?: string;
}

/** Check-in tal como lo devuelve la API. */
export interface CheckIn {
  id: string;
  usuarioId: string;
  fichaId: string;
  metodo: string;
  ubicacion: PuntoGeo | null;
  precisionM: number | null;
  distanciaM: number | null;
  duracionMin: number | null;
  opId: string;
  fecha: string;
  sincronizado: boolean;
}

/** Calificación por criterio (D-08). */
export interface CriterioResena {
  criterioSlug: string;
  valor: number;
}

/** POST /resenas (E-31). */
export interface CrearResenaPeticion {
  /** UUID v4 del cliente; repetirlo devuelve la reseña existente (OLA-4). */
  opId?: string;
  fichaId: string;
  /** Obligatorio para `origen='verificada'`; debe ser un check-in propio. */
  checkInId?: string;
  calificacion: number;
  texto?: string;
  origen: 'verificada' | 'semilla';
  criterios?: CriterioResena[];
}

/** Reseña tal como la devuelve la API. */
export interface Resena {
  id: string;
  usuarioId: string;
  fichaId: string;
  checkInId: string | null;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  oculta: boolean;
  creadoEn: string;
}

/** POST /aportes (E-52). */
export interface CrearAportePeticion {
  /** UUID v4 del cliente; repetirlo devuelve el aporte existente (OLA-4). */
  opId?: string;
  fichaId: string;
  tipo: string;
  texto?: string;
  duracionMin?: number;
  fotos?: string[];
  /**
   * Semántica de contacto §7: si es `true`, el usuario debe tener un check-in
   * propio en la ficha. El esquema de B4 no guarda la bandera.
   */
  visitaVerificada?: boolean;
}

/** Aporte (E-52 / E-57). */
export interface Aporte {
  id: string;
  fichaId: string;
  usuarioId: string;
  tipo: string;
  texto: string | null;
  duracionMin: number | null;
  fotos: string[];
  estado: EstadoAporte;
  creadoEn: string;
}

/** Estados de moderación de un aporte. */
export type EstadoAporte = 'pendiente' | 'aprobado' | 'rechazado';

/** POST /admin/aportes/:id/moderar (E-57). */
export interface ModerarAportePeticion {
  estado: Exclude<EstadoAporte, 'pendiente'>;
}

/** PATCH /admin/resenas/:id (soporte del panel §8). */
export interface ModerarResenaPeticion {
  oculta: boolean;
}

/** Fuentes de `duracion_observada`. */
export type FuenteDuracion =
  | 'proveedor'
  | 'categoria'
  | 'check_in'
  | 'aporte'
  | 'modelo';

/** Fila agregada por fuente. */
export interface FuenteDuracionObservada {
  fuente: FuenteDuracion;
  p50Min: number | null;
  p90Min: number | null;
  n: number;
  actualizadoEn: string;
}

/** GET /fichas/:id/duracion (E-55): declaración + observaciones por fuente. */
export interface DuracionObservada {
  fichaId: string;
  declaracion: { duracionMin: number | null; duracionMax: number | null };
  fuentes: FuenteDuracionObservada[];
}

/** Estado de favorito devuelto por los endpoints de E-52. */
export interface EstadoFavorito {
  fichaId: string;
  favorito: boolean;
}

/** Consulta del botón de favorito (`GET /fichas/:id/favorito`). */
export interface EstadoFavoritoConsulta {
  esFavorito: boolean;
}

/** Autor resumido de una reseña pública: solo el nombre visible. */
export interface AutorResena {
  nombre: string;
}

/**
 * Reseña pública de una ficha (`GET /fichas/:id/resenas`). Incluye las semilla
 * con `origen` para que la UI las etiquete como ejemplo.
 */
export interface ResenaFicha {
  id: string;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  creadoEn: string;
  autor: AutorResena;
}
