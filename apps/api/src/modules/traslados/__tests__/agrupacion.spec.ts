import { agruparPares } from '../services/agrupacion';
import type { ParTraslado } from '../tipos';

/** OLA-3-B2 — cotas de la matriz: máximo N orígenes × N destinos por petición. */
describe('agruparPares', () => {
  function pares(cantidad: number): ParTraslado[] {
    const lista: ParTraslado[] = [];
    for (let origen = 0; origen < cantidad; origen += 1) {
      for (let destino = 0; destino < cantidad; destino += 1) {
        if (origen !== destino) {
          lista.push({
            origenId: `p${origen}`,
            destinoId: `p${destino}`,
          });
        }
      }
    }
    return lista;
  }

  it('respeta el máximo de orígenes y destinos por bloque', () => {
    const bloques = agruparPares(pares(12), 5);

    expect(bloques.length).toBeGreaterThan(1);
    for (const bloque of bloques) {
      const origenes = new Set(bloque.map((par) => par.origenId));
      const destinos = new Set(bloque.map((par) => par.destinoId));
      expect(origenes.size).toBeLessThanOrEqual(5);
      expect(destinos.size).toBeLessThanOrEqual(5);
    }
    // No se pierde ni se repite ningún par.
    const total = bloques.reduce((suma, bloque) => suma + bloque.length, 0);
    expect(total).toBe(pares(12).length);
  });

  it('un lote chico cabe en un solo bloque', () => {
    const entrada = pares(3);
    expect(agruparPares(entrada, 50)).toEqual([entrada]);
  });

  it('rechaza un lado inválido', () => {
    expect(() => agruparPares([], 0)).toThrow(/ladoMaximo/);
  });
});
