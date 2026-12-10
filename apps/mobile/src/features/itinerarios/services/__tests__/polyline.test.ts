import {
  construirSegmentos,
  decodificarPolyline,
  PRECISION_VALHALLA,
} from '../polyline';

/**
 * OLA-3-B3 móvil — decodificador de polylines de Valhalla (precisión 6).
 *
 * Vectores: (1) el primer punto de un `shape` real devuelto por Valhalla 3.9.3
 * para Calvillo → Presa La Codorniz; (2) una polyline manual con tres puntos.
 */
describe('polyline (Valhalla, precisión 6)', () => {
  it('usa precisión 6 y decodifica el primer punto de un shape real', () => {
    const puntos = decodificarPolyline('epjth@`rn|bE');

    expect(PRECISION_VALHALLA).toBe(6);
    expect(puntos).toHaveLength(1);
    expect(puntos[0]?.latitude).toBeCloseTo(21.845779, 6);
    expect(puntos[0]?.longitude).toBeCloseTo(-102.719281, 6);
  });

  it('decodifica un vector manual con deltas positivos y negativos', () => {
    // ?? = (0, 0); AE = (+1e-6 lat, +2e-6 lng); @B = (-1e-6, -2e-6).
    expect(decodificarPolyline('??AC@B')).toEqual([
      { latitude: 0, longitude: 0 },
      { latitude: 0.000001, longitude: 0.000002 },
      { latitude: 0, longitude: 0 },
    ]);
  });

  it('una polyline vacía no produce puntos y una truncada falla', () => {
    expect(decodificarPolyline('')).toEqual([]);
    expect(() => decodificarPolyline('e')).toThrow(/truncada/i);
  });
});

describe('construirSegmentos (Ola 3)', () => {
  it('prefiere la polyline real del par y no necesita coordenadas', () => {
    const segmentos = construirSegmentos([
      { poiId: 'poi-1' },
      { poiId: 'poi-2', polyline: '??AC@B' },
    ]);

    expect(segmentos).toHaveLength(1);
    expect(segmentos[0]?.estimado).toBe(false);
    expect(segmentos[0]?.puntos).toHaveLength(3);
  });

  it('sin polyline usa la línea recta entre las coordenadas disponibles', () => {
    const segmentos = construirSegmentos(
      [{ poiId: 'poi-1' }, { poiId: 'poi-2' }],
      {
        'poi-1': { lat: 21.88, lng: -102.3 },
        'poi-2': { lat: 21.9, lng: -102.31 },
      },
    );

    expect(segmentos).toEqual([
      {
        puntos: [
          { latitude: 21.88, longitude: -102.3 },
          { latitude: 21.9, longitude: -102.31 },
        ],
        estimado: true,
      },
    ]);
  });

  it('no inventa un tramo si faltan las coordenadas de una parada', () => {
    const segmentos = construirSegmentos(
      [{ poiId: 'poi-1' }, { poiId: 'poi-2' }],
      { 'poi-1': { lat: 21.88, lng: -102.3 } },
    );

    expect(segmentos).toEqual([]);
  });

  it('cada día empieza sin conectar con el día anterior', () => {
    const dia1 = construirSegmentos(
      [{ poiId: 'poi-1' }, { poiId: 'poi-2' }],
      {
        'poi-1': { lat: 21.88, lng: -102.3 },
        'poi-2': { lat: 21.9, lng: -102.3 },
      },
    );
    const dia2 = construirSegmentos(
      [{ poiId: 'poi-3' }, { poiId: 'poi-4' }],
      {
        'poi-3': { lat: 22.1, lng: -102.4 },
        'poi-4': { lat: 22.2, lng: -102.4 },
      },
    );

    expect(dia1).toHaveLength(1);
    expect(dia2).toHaveLength(1);
    expect(dia1[0]?.puntos[0]?.latitude).toBe(21.88);
    expect(dia2[0]?.puntos[0]?.latitude).toBe(22.1);
  });
});
