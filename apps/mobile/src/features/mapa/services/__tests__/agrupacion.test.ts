import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import { agruparPois, CELDAS_POR_EJE } from '../agrupacion.service';

const REGION = { latitudeDelta: 0.08, longitudeDelta: 0.08 };

function poi(id: string, lat: number, lng: number) {
  return {
    ...crearPoiVista({ id, ubicacion: { lat, lng } }),
    distanciaM: null,
  };
}

describe('agruparPois (FRONT-05 tarea 1)', () => {
  it(`divide la región en ${CELDAS_POR_EJE}² celdas y agrupa los cercanos`, () => {
    const grupos = agruparPois(
      [
        poi('a', 21.8800, -102.2960),
        poi('b', 21.8801, -102.2961),
        poi('c', 21.95, -102.2),
      ],
      REGION,
    );

    expect(grupos).toHaveLength(2);
    expect(grupos[0]?.pois).toHaveLength(2);
    expect(grupos[0]?.id.startsWith('grupo-')).toBe(true);
    expect(grupos[1]?.pois.map((p) => p.id)).toEqual(['c']);
    // Un grupo de un solo POI conserva su id para no perder la referencia.
    expect(grupos[1]?.id).toBe('c');
  });

  it('centra el grupo en el promedio de sus pines', () => {
    const grupos = agruparPois(
      [poi('a', 21.88, -102.3), poi('b', 21.8802, -102.2998)],
      REGION,
    );

    expect(grupos[0]?.lat).toBeCloseTo(21.8801, 6);
    expect(grupos[0]?.lng).toBeCloseTo(-102.2999, 6);
  });

  it('descarta coordenadas inválidas', () => {
    const grupos = agruparPois([poi('a', Number.NaN, -102.3)], REGION);
    expect(grupos).toHaveLength(0);
  });

  it('con una región inválida usa una rejilla mínima y no pierde pines', () => {
    const grupos = agruparPois(
      [poi('a', 21.88, -102.3), poi('b', 21.88, -102.3)],
      { latitudeDelta: 0, longitudeDelta: 0 },
    );
    expect(grupos).toHaveLength(1);
    expect(grupos[0]?.pois).toHaveLength(2);
  });
});
