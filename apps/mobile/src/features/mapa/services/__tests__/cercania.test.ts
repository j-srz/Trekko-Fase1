import type { PoiResumen, RespuestaPaginada } from '@trekko/contracts';
import { haversineMetros, RADIO_TIERRA_M } from '@trekko/itinerario-core';

import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import {
  CercaniaService,
  construirRuta,
  filtrarPoisMapa,
  LIMITE_PAGINA,
  MAX_PAGINAS,
  municipioMasCercano,
  type PuertoCliente,
} from '../cercania.service';
import { FILTROS_MAPA_INICIALES, type OrigenMapa } from '../../types';

const AGUASCALIENTES = { lat: 21.8798228, lng: -102.2960467 };
const USUARIO: OrigenMapa = { tipo: 'usuario', lat: 21.88, lng: -102.296 };

function resumen(id: string, lat = AGUASCALIENTES.lat, lng = AGUASCALIENTES.lng): PoiResumen {
  return {
    id,
    nombre: `Lugar ${id}`,
    categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
    municipioId: 1,
    destinoId: 1,
    esEjemplo: false,
    ubicacion: { lat, lng },
    costoPromedio: 100,
    abiertoAhora: true,
    destacado: false,
    puntuacionVisible: null,
    numResenas: 0,
    enlaces: {},
  };
}

function pagina(
  data: PoiResumen[],
  total: number,
  limit: number = LIMITE_PAGINA,
): RespuestaPaginada<PoiResumen> {
  return { data, meta: { page: 1, limit, total } };
}

/** Cliente con la firma genérica del puerto y acceso al mock para aserciones. */
function clienteCon(
  obtener: () => Promise<RespuestaPaginada<PoiResumen>>,
): { cliente: PuertoCliente; get: jest.Mock } {
  const get = jest.fn(obtener);
  return { cliente: { get: get as unknown as PuertoCliente['get'] }, get };
}

describe('haversine (paridad con el API)', () => {
  it('mide 0 metros en el mismo punto', () => {
    expect(haversineMetros(AGUASCALIENTES, AGUASCALIENTES)).toBe(0);
  });

  it('usa el radio terrestre del API y ~111.2 km por grado de latitud', () => {
    expect(RADIO_TIERRA_M).toBe(6_371_008.8);
    const metros = haversineMetros({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(metros).toBeGreaterThan(111_100);
    expect(metros).toBeLessThan(111_300);
  });

  it('es simétrica', () => {
    const ida = haversineMetros(AGUASCALIENTES, { lat: 21.9, lng: -102.3 });
    const vuelta = haversineMetros({ lat: 21.9, lng: -102.3 }, AGUASCALIENTES);
    expect(ida).toBeCloseTo(vuelta, 6);
  });
});

describe('municipioMasCercano', () => {
  const municipios = [
    { id: 1, centroide: AGUASCALIENTES },
    { id: 2, centroide: { lat: 21.8469072, lng: -102.7187506 } },
  ];

  it('elige el centroide más próximo a la ubicación', () => {
    const cercano = municipioMasCercano(municipios, { lat: 21.845, lng: -102.72 });
    expect(cercano?.id).toBe(2);
  });

  it('devuelve null sin municipios', () => {
    expect(municipioMasCercano([], AGUASCALIENTES)).toBeNull();
  });
});

describe('filtrarPoisMapa (tarea 4)', () => {
  const cafeteria = crearPoiVista({
    id: 'cafeteria',
    nombre: 'Cafetería',
    categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
    municipioId: 1,
    ubicacion: { lat: 21.8805, lng: -102.296 },
    horario: null,
  });
  const museo = crearPoiVista({
    id: 'museo',
    nombre: 'Museo',
    categoria: { id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' },
    municipioId: 2,
    ubicacion: { lat: 21.9, lng: -102.29 },
    horario: {
      lun: [],
      mar: [],
      mie: [],
      jue: [],
      vie: [],
      sab: [],
      dom: [],
    },
  });

  const ahora = new Date('2026-11-24T12:00:00.000Z');

  it('filtra por radio y calcula distancia solo desde la ubicación real', () => {
    const pois = filtrarPoisMapa(
      [cafeteria, museo],
      { ...FILTROS_MAPA_INICIALES, radioM: 1000 },
      USUARIO,
      ahora,
    );

    expect(pois.map((poi) => poi.id)).toEqual(['cafeteria']);
    expect(pois[0]?.distanciaM).toBeGreaterThan(0);
    expect(pois[0]?.distanciaM).toBeLessThan(200);
  });

  it('no expone distancia desde el centroide del municipio', () => {
    const origen: OrigenMapa = {
      tipo: 'municipio',
      municipioId: 1,
      lat: AGUASCALIENTES.lat,
      lng: AGUASCALIENTES.lng,
      nombre: 'Aguascalientes',
    };

    const pois = filtrarPoisMapa(
      [cafeteria, museo],
      { ...FILTROS_MAPA_INICIALES, radioM: 1000 },
      origen,
      ahora,
    );

    expect(pois.map((poi) => poi.id)).toEqual(['cafeteria']);
    expect(pois[0]?.distanciaM).toBeNull();
  });

  it('aplica categorías, municipio y «Abierto ahora»', () => {
    const porCategoria = filtrarPoisMapa(
      [cafeteria, museo],
      { ...FILTROS_MAPA_INICIALES, categorias: ['atractivo'] },
      USUARIO,
      ahora,
    );
    expect(porCategoria.map((poi) => poi.id)).toEqual(['museo']);

    const porMunicipio = filtrarPoisMapa(
      [cafeteria, museo],
      { ...FILTROS_MAPA_INICIALES, municipioId: 2, radioM: 50_000 },
      USUARIO,
      ahora,
    );
    expect(porMunicipio.map((poi) => poi.id)).toEqual(['museo']);

    const abiertos = filtrarPoisMapa(
      [cafeteria, museo],
      { ...FILTROS_MAPA_INICIALES, soloAbiertos: true, radioM: 50_000 },
      USUARIO,
      ahora,
    );
    // El horario desconocido se conserva; el museo (cerrado) se oculta.
    expect(abiertos.map((poi) => poi.id)).toEqual(['cafeteria']);
  });
});

describe('CercaniaService (E-08)', () => {
  it('construye la query con posición, radio, filtros y orden', () => {
    const ruta = construirRuta(
      {
        origen: AGUASCALIENTES,
        radioM: 5000,
        categorias: ['restaurante', 'artesania'],
        municipioId: 2,
        soloAbiertos: true,
        ahora: new Date('2026-11-24T18:00:00.000Z'),
      },
      2,
    );

    expect(ruta).toContain('/pois/cercanos?');
    expect(ruta).toContain('lat=21.8798228');
    expect(ruta).toContain('lng=-102.2960467');
    expect(ruta).toContain('radioM=5000');
    expect(ruta).toContain('categoria=restaurante%2Cartesania');
    expect(ruta).toContain('municipioId=2');
    expect(ruta).toContain('abiertoEn=2026-11-24T18%3A00%3A00.000Z');
    expect(ruta).toContain('orden=distancia');
    expect(ruta).toContain('page=2');
  });

  it('pagina y guarda cada resumen en la caché local', async () => {
    const respuestas = [
      pagina([resumen('a'), resumen('b')], 3, 2),
      pagina([resumen('c')], 3, 2),
    ];
    const { cliente, get } = clienteCon(
      async () => respuestas.shift() as RespuestaPaginada<PoiResumen>,
    );
    const poiRepo = { guardarResumen: jest.fn(async () => undefined) };
    const servicio = new CercaniaService({ cliente, poiRepo });

    const resultado = await servicio.buscarCercanos({
      origen: AGUASCALIENTES,
      radioM: 5000,
      categorias: [],
      municipioId: null,
      soloAbiertos: false,
      ahora: new Date('2026-11-24T18:00:00.000Z'),
    });

    expect(resultado).toEqual({ total: 3, descargados: 3 });
    expect(get).toHaveBeenCalledTimes(2);
    expect(poiRepo.guardarResumen).toHaveBeenCalledTimes(3);
    expect(poiRepo.guardarResumen).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'c' }),
    );
  });

  it(`se detiene tras ${MAX_PAGINAS} páginas si el servidor no termina`, async () => {
    const { cliente, get } = clienteCon(async () =>
      pagina([resumen('a'), resumen('b')], 999, 2),
    );
    const poiRepo = { guardarResumen: jest.fn(async () => undefined) };
    const servicio = new CercaniaService({ cliente, poiRepo });

    await servicio.buscarCercanos({
      origen: AGUASCALIENTES,
      radioM: 5000,
      categorias: [],
      municipioId: null,
      soloAbiertos: false,
      ahora: new Date(),
    });

    expect(get).toHaveBeenCalledTimes(MAX_PAGINAS);
  });

  it('propaga el error para que el hook decida si es de red', async () => {
    const { cliente } = clienteCon(async () => {
      throw new Error('fallo');
    });
    const servicio = new CercaniaService({
      cliente,
      poiRepo: { guardarResumen: jest.fn(async () => undefined) },
    });

    await expect(
      servicio.buscarCercanos({
        origen: AGUASCALIENTES,
        radioM: 5000,
        categorias: [],
        municipioId: null,
        soloAbiertos: false,
        ahora: new Date(),
      }),
    ).rejects.toThrow('fallo');
  });
});
