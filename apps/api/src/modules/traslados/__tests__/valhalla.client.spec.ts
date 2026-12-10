import {
  ErrorValhalla,
  ValhallaClient,
} from '../services/valhalla.client';

/**
 * OLA-3-B2 — cliente de Valhalla con `fetch` simulado. Las pruebas de la API
 * nunca dependen del contenedor: la matriz real se valida a mano con el CLI.
 */

const ORIGEN = { lat: 21.8, lng: -102.7 };
const DESTINO = { lat: 21.9, lng: -102.6 };

function respuesta(
  cuerpo: unknown,
  opciones: { ok?: boolean; status?: number } = {},
): Response {
  return {
    ok: opciones.ok ?? true,
    status: opciones.status ?? 200,
    json: async () => cuerpo,
    text: async () => JSON.stringify(cuerpo),
  } as Response;
}

const fetchOriginal = global.fetch;

afterEach(() => {
  global.fetch = fetchOriginal;
});

describe('ValhallaClient', () => {
  it('convierte la matriz de km/s a m/s y respeta los índices', async () => {
    const fetchFalso = jest.fn(async (_url: string, _inicio: RequestInit) =>
      respuesta({
        sources_to_targets: [
          [
            { from_index: 0, to_index: 0, time: 1336.4, distance: 22.124 },
            { from_index: 0, to_index: 1, time: 0, distance: 0 },
          ],
          [
            { from_index: 1, to_index: 0, time: 60, distance: 1.5 },
          ],
        ],
      }),
    );
    global.fetch = fetchFalso as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://valhalla:8002/' });
    const celdas = await cliente.matriz({
      perfil: 'auto',
      origenes: [ORIGEN, { lat: 21.85, lng: -102.65 }],
      destinos: [DESTINO, ORIGEN],
    });

    expect(celdas).toEqual([
      { desde: 0, hasta: 0, distanciaM: 22124, duracionS: 1336 },
      { desde: 0, hasta: 1, distanciaM: 0, duracionS: 0 },
      { desde: 1, hasta: 0, distanciaM: 1500, duracionS: 60 },
    ]);

    const [url, inicio] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://valhalla:8002/sources_to_targets');
    expect(JSON.parse(String(inicio.body))).toMatchObject({
      costing: 'auto',
      units: 'kilometers',
      sources: [
        { lat: ORIGEN.lat, lon: ORIGEN.lng },
        { lat: 21.85, lon: -102.65 },
      ],
      targets: [
        { lat: DESTINO.lat, lon: DESTINO.lng },
        { lat: ORIGEN.lat, lon: ORIGEN.lng },
      ],
    });
  });

  it('traduce el perfil de producto al costing de Valhalla', async () => {
    const fetchFalso = jest.fn(async (_url: string, _inicio: RequestInit) =>
      respuesta({ sources_to_targets: [[{ time: 1, distance: 0.1 }]] }),
    );
    global.fetch = fetchFalso as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://valhalla:8002' });
    await cliente.matriz({
      perfil: 'caminando',
      origenes: [ORIGEN],
      destinos: [DESTINO],
    });

    const [, inicio] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(inicio.body))).toMatchObject({
      costing: 'pedestrian',
    });
  });

  it('falla con ErrorValhalla cuando el motor responde con error', async () => {
    global.fetch = jest.fn(async () =>
      respuesta({ error: 'No edge found near location' }, { ok: false, status: 400 }),
    ) as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://valhalla:8002' });

    await expect(
      cliente.matriz({
        perfil: 'auto',
        origenes: [ORIGEN],
        destinos: [DESTINO],
      }),
    ).rejects.toThrow(/400/);
  });

  it('falla cuando no hay conexión con el motor', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://127.0.0.1:8002' });

    const error = await cliente
      .ruta({ perfil: 'auto', origen: ORIGEN, destino: DESTINO })
      .catch((capturado: unknown) => capturado);

    expect(error).toBeInstanceOf(ErrorValhalla);
    expect((error as Error).message).toMatch(/No se pudo contactar Valhalla/);
  });

  it('une los legs de una ruta en una sola polyline', async () => {
    global.fetch = jest.fn(async () =>
      respuesta({
        trip: {
          summary: { length: 2.5, time: 300.4 },
          legs: [{ shape: '??AC' }, { shape: 'ACAC' }],
        },
      }),
    ) as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://valhalla:8002' });
    const ruta = await cliente.ruta({
      perfil: 'bicicleta',
      origen: ORIGEN,
      destino: DESTINO,
    });

    expect(ruta.distanciaM).toBe(2500);
    expect(ruta.duracionS).toBe(300);
    expect(ruta.coordenadas).toEqual([
      { lat: 0, lng: 0 },
      { lat: 0.000001, lng: 0.000002 },
      { lat: 0.000002, lng: 0.000004 },
    ]);
    // Recodificada sin duplicar el vértice del empalme.
    expect(ruta.polyline).toBe('??ACAC');
  });

  it('rechaza una ruta sin trazo', async () => {
    global.fetch = jest.fn(async () =>
      respuesta({ trip: { summary: { length: 1, time: 60 }, legs: [] } }),
    ) as typeof fetch;

    const cliente = new ValhallaClient({ baseUrl: 'http://valhalla:8002' });

    await expect(
      cliente.ruta({ perfil: 'auto', origen: ORIGEN, destino: DESTINO }),
    ).rejects.toThrow(/trip\.legs/);
  });
});
