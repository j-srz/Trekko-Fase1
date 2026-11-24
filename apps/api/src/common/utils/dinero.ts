/**
 * Dinero en MXN (01 §4): la BD usa `numeric(10,2)` y el JSON `number` con ≤ 2
 * decimales, pero TODO cálculo se hace en centavos enteros.
 */

/** Moneda única del sistema. */
export const MONEDA = 'MXN' as const;

/** Convierte pesos MXN a centavos enteros (redondeo explícito, nunca float). */
export function aCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}

/** Convierte centavos a pesos con ≤ 2 decimales (formato del JSON). */
export function aPesos(centavos: number): number {
  return Math.round(centavos) / 100;
}
