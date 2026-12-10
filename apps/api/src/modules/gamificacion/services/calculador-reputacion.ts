/**
 * BACK-08 §5.2 — fórmula de reputación, pura y sin dependencias de Nest/BD.
 *
 * Es la contraparte en TypeScript de `recalcular_calificacion` (migración
 * `ReputacionYAportes`, OLA-2-B4) y fija el mismo comportamiento que la Tabla
 * 43: `(v·R + m·C)/(v+m)` con `m = 10`, redondeo a 2 decimales.
 *
 * No es un endpoint ni adelanta la API de `gamificacion` (BACK-08/B5): solo
 * deja la regla probada y reutilizable por el módulo cuando se implemente.
 */
export const M_POR_DEFECTO = 10;

/** Redondeo a 2 decimales, equivalente a `round(numeric, 2)` de PostgreSQL. */
export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Puntuación visible (Tabla 43).
 *
 * @param r promedio de las reseñas visibles de la ficha (0–5).
 * @param v número de reseñas visibles.
 * @param c promedio global de calificaciones visibles (4.0 si no hay).
 * @param m peso del prior (10 por defecto).
 */
export function puntuacionVisible(
  r: number,
  v: number,
  c: number,
  m: number = M_POR_DEFECTO,
): number {
  if (!Number.isFinite(r) || !Number.isFinite(v) || !Number.isFinite(c)) {
    throw new RangeError('La puntuación requiere números finitos.');
  }
  if (v < 0 || m < 0) {
    throw new RangeError('El número de reseñas y el peso no pueden ser negativos.');
  }

  const total = v + m;
  if (total === 0) {
    return redondear2(c);
  }
  return redondear2((v * r + m * c) / total);
}
