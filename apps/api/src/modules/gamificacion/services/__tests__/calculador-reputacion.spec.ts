import { puntuacionVisible, redondear2 } from '../calculador-reputacion';

/**
 * Tabla 43 de BACK-08 (C = 4.0, m = 10). Misma evidencia que la prueba SQL de
 * `recalcular_calificacion`; protege la paridad si alguna de las dos cambia.
 */
describe('CalculadorReputacion — Tabla 43 de BACK-08', () => {
  it('A: R = 5.0, v = 2 → 4.17', () => {
    expect(puntuacionVisible(5, 2, 4)).toBe(4.17);
  });

  it('B: R = 4.5, v = 40 → 4.40', () => {
    expect(puntuacionVisible(4.5, 40, 4)).toBe(4.4);
    expect(puntuacionVisible(4.5, 40, 4).toFixed(2)).toBe('4.40');
  });

  it('C: R = 2.0, v = 3 → 3.54', () => {
    expect(puntuacionVisible(2, 3, 4)).toBe(3.54);
  });

  it('sin reseñas visibles la ponderada es C', () => {
    expect(puntuacionVisible(0, 0, 4)).toBe(4);
  });

  it('redondea a dos decimales y rechaza entradas negativas', () => {
    expect(redondear2(4.166666)).toBe(4.17);
    expect(() => puntuacionVisible(4, -1, 4)).toThrow(RangeError);
    expect(() => puntuacionVisible(Number.NaN, 1, 4)).toThrow(RangeError);
  });
});
