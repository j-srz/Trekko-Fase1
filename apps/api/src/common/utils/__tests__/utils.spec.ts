import { respuestaPaginada } from '../../dto/paginacion.dto';
import { aCentavos, aPesos, MONEDA } from '../dinero';
import { aIso, desdeIso, esFechaCalendario, esHora } from '../fechas';
import { haversineMetros, puntoDesde } from '../geo';

describe('utils/geo', () => {
  it('haversine: distancia 0 al mismo punto', () => {
    const punto = { lat: 20.5, lng: -103.3 };
    expect(haversineMetros(punto, punto)).toBe(0);
  });

  it('haversine: ~111.2 km por grado de latitud', () => {
    const metros = haversineMetros({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(metros).toBeGreaterThan(111_000);
    expect(metros).toBeLessThan(111_400);
  });

  it('puntoDesde(lat, lng) devuelve el par con lng primero (ST_MakePoint)', () => {
    expect(puntoDesde(20.5, -103.3)).toEqual({ lng: -103.3, lat: 20.5 });
  });
});

describe('utils/dinero', () => {
  it('convierte pesos a centavos y de vuelta', () => {
    expect(aCentavos(199.99)).toBe(19999);
    expect(aPesos(19999)).toBe(199.99);
  });

  it('MONEDA es MXN', () => {
    expect(MONEDA).toBe('MXN');
  });
});

describe('utils/fechas', () => {
  it('aIso/desdeIso redondean sin pérdida', () => {
    const original = new Date('2026-11-24T12:00:00.000Z');
    expect(desdeIso(aIso(original))).toEqual(original);
  });

  it('desdeIso lanza con texto inválido', () => {
    expect(() => desdeIso('no-es-fecha')).toThrow(TypeError);
  });

  it('esFechaCalendario valida formato y semántica', () => {
    expect(esFechaCalendario('2026-02-28')).toBe(true);
    expect(esFechaCalendario('2026-02-30')).toBe(false);
    expect(esFechaCalendario('2026-2-28')).toBe(false);
    expect(esFechaCalendario('2026-11-24T10:00:00Z')).toBe(false);
  });

  it('esHora valida HH:mm y acepta 24:00 como cierre (contrato Horario)', () => {
    expect(esHora('09:00')).toBe(true);
    expect(esHora('23:59')).toBe(true);
    expect(esHora('24:00')).toBe(true);
    expect(esHora('24:01')).toBe(false);
    expect(esHora('9:00')).toBe(false);
    expect(esHora('09:60')).toBe(false);
  });
});

describe('dto/paginacion', () => {
  it('respuestaPaginada produce { data, meta } exacto', () => {
    expect(
      respuestaPaginada([1, 2], { page: 1, limit: 2, total: 5 }),
    ).toEqual({ data: [1, 2], meta: { page: 1, limit: 2, total: 5 } });
  });
});
