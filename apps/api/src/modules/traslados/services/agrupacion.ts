import type { ParTraslado } from '../tipos';

/**
 * Agrupa pares en bloques que respetan las cotas de Valhalla: como máximo
 * `ladoMaximo` orígenes × `ladoMaximo` destinos por petición (50 × 50 = 2500
 * celdas, el límite por defecto de `max_matrix_location_pairs`).
 *
 * El agrupamiento es codicioso y determinista: el worker reanuda por el orden
 * de la vista, así que un corte no cambia el resultado.
 */
export function agruparPares(
  pares: readonly ParTraslado[],
  ladoMaximo = 50,
): ParTraslado[][] {
  if (!Number.isInteger(ladoMaximo) || ladoMaximo < 1) {
    throw new Error(`ladoMaximo inválido: ${ladoMaximo}`);
  }

  const bloques: ParTraslado[][] = [];
  let actual: ParTraslado[] = [];
  let origenes = new Set<string>();
  let destinos = new Set<string>();

  const cerrar = (): void => {
    if (actual.length > 0) {
      bloques.push(actual);
    }
    actual = [];
    origenes = new Set<string>();
    destinos = new Set<string>();
  };

  for (const par of pares) {
    const nuevoOrigen = !origenes.has(par.origenId);
    const nuevoDestino = !destinos.has(par.destinoId);
    const excede =
      (nuevoOrigen && origenes.size >= ladoMaximo) ||
      (nuevoDestino && destinos.size >= ladoMaximo);

    if (actual.length > 0 && excede) {
      cerrar();
    }

    actual.push(par);
    origenes.add(par.origenId);
    destinos.add(par.destinoId);
  }

  cerrar();
  return bloques;
}
