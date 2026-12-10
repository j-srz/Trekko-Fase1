/**
 * API pública de `gamificacion` (01 §2.2 R1).
 *
 * OLA-2-B4 solo expone la fórmula pura de reputación; check-in, reseñas y
 * puntos llegan con la API de B5/BACK-08.
 */
export {
  M_POR_DEFECTO,
  puntuacionVisible,
  redondear2,
} from './services/calculador-reputacion';
