import {
  codificarPolyline,
  construirWktLineString,
  decodificarPolyline,
  PRECISION_VALHALLA,
} from '../services/polyline';

/**
 * OLA-3-B2 — decodificador de polylines de Valhalla (precisión 6).
 *
 * Vectores: (1) una polyline calculada a mano con la definición del formato;
 * (2) el primer punto de un `shape` real devuelto por Valhalla 3.9.3 para
 * Calvillo → Presa La Codorniz (debe caer junto al origen pedido).
 */
describe('polyline (Valhalla, precisión 6)', () => {
  it('decodifica un vector calculado a mano', () => {
    // ?? = (0, 0); AE = delta (+1e-6 lat, +2e-6 lng); @B = delta (-1e-6, -2e-6)
    expect(decodificarPolyline('??AC@B')).toEqual([
      { lat: 0, lng: 0 },
      { lat: 0.000001, lng: 0.000002 },
      { lat: 0, lng: 0 },
    ]);
  });

  it('decodifica el primer punto de un shape real de Valhalla', () => {
    // Prefijo de dos valores (primer par lat/lng) de /route auto
    // Calvillo (21.8455, -102.7192) → Presa La Codorniz.
    const coordenadas = decodificarPolyline('epjth@`rn|bE');

    expect(coordenadas).toHaveLength(1);
    expect(coordenadas[0].lat).toBeCloseTo(21.845779, 6);
    expect(coordenadas[0].lng).toBeCloseTo(-102.719281, 6);
    // El snap de Valhalla no mueve el punto más de ~200 m del origen pedido.
    expect(Math.abs(coordenadas[0].lat - 21.8455)).toBeLessThan(0.002);
    expect(Math.abs(coordenadas[0].lng + 102.7192)).toBeLessThan(0.002);
  });

  it('codificar y decodificar es ida y vuelta', () => {
    const original = [
      { lat: 21.8455, lng: -102.7192 },
      { lat: 21.9997, lng: -102.6675 },
      { lat: 21.88, lng: -102.3 },
    ];
    const codificada = codificarPolyline(original);

    expect(decodificarPolyline(codificada)).toEqual(original);
    expect(PRECISION_VALHALLA).toBe(6);
  });

  it('una polyline vacía no produce coordenadas', () => {
    expect(decodificarPolyline('')).toEqual([]);
  });

  it('rechaza una polyline truncada', () => {
    expect(() => decodificarPolyline('e')).toThrow(/truncada/i);
  });

  it('construye WKT con longitud antes que latitud', () => {
    expect(
      construirWktLineString([
        { lat: 21.5, lng: -102.5 },
        { lat: 21.6, lng: -102.6 },
      ]),
    ).toBe('LINESTRING(-102.5 21.5, -102.6 21.6)');
  });

  it('no inventa una geometría con menos de dos puntos', () => {
    expect(construirWktLineString([])).toBeNull();
    expect(construirWktLineString([{ lat: 21.5, lng: -102.5 }])).toBeNull();
  });
});
