import { haversineKm, haversineMetros, RADIO_TIERRA_M } from '../src';

describe('itinerario-core — distancias', () => {
  it('usa el radio medio terrestre de la IUGG', () => {
    expect(RADIO_TIERRA_M).toBe(6_371_008.8);
  });

  it('0 m entre el mismo punto', () => {
    expect(haversineMetros({ lat: 21.88, lng: -102.3 }, { lat: 21.88, lng: -102.3 })).toBe(0);
  });

  it('un grado de latitud ronda 111.2 km', () => {
    const km = haversineKm({ lat: 21, lng: -102.3 }, { lat: 22, lng: -102.3 });
    expect(km).toBeGreaterThan(111.1);
    expect(km).toBeLessThan(111.3);
  });
});
