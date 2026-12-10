/**
 * API pública de `gamificacion` (01 §2.2 R1).
 *
 * OLA-2-B5 expone el módulo con check-in, reseñas, aportes, favoritos y
 * duración observada. La fórmula pura de reputación se conserva.
 */
export { GamificacionModule } from './gamificacion.module';
export {
  M_POR_DEFECTO,
  puntuacionVisible,
  redondear2,
} from './services/calculador-reputacion';
