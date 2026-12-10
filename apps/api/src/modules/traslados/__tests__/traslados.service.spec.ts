import type { TrasladoRepository } from '../repositories/traslado.repository';
import type { ClienteValhalla } from '../services/valhalla.client';
import { ErrorValhalla } from '../services/valhalla.client';
import { TrasladosService } from '../services/traslados.service';
import type {
  Coordenada,
  FilaMatriz,
  ParTraslado,
  PerfilTraslado,
} from '../tipos';

/**
 * OLA-3-B2 — lógica del worker con repositorio y cliente simulados.
 * La idempotencia real (upssert contra PostGIS) se prueba en
 * `test/traslados.e2e-spec.ts`; aquí se fija el comportamiento de los lotes,
 * el reintento por origen y el recorte de trazos.
 */

const PUNTOS: Record<string, Coordenada> = {
  p1: { lat: 21.8, lng: -102.7 },
  p2: { lat: 21.9, lng: -102.6 },
  p3: { lat: 22.0, lng: -102.5 },
};

function crearRepositorioFalso(pendientes: Map<PerfilTraslado, ParTraslado[]>) {
  const filas = new Map<string, FilaMatriz>();
  const repo = {
    listarFaltantes: jest.fn(
      async (perfil: PerfilTraslado, limite: number) =>
        (pendientes.get(perfil) ?? []).slice(0, limite),
    ),
    obtenerPuntosRuteo: jest.fn(async (ids: readonly string[]) => {
      const mapa = new Map<string, Coordenada>();
      for (const id of ids) {
        const punto = PUNTOS[id];
        if (punto) {
          mapa.set(id, punto);
        }
      }
      return mapa;
    }),
    upsertMatriz: jest.fn(
      async (nuevas: readonly FilaMatriz[]) => {
        let insertados = 0;
        let actualizados = 0;
        for (const fila of nuevas) {
          const clave = `${fila.perfil}:${fila.origenId}:${fila.destinoId}`;
          if (filas.has(clave)) {
            actualizados += 1;
          } else {
            insertados += 1;
          }
          filas.set(clave, fila);
          const lista = pendientes.get(fila.perfil) ?? [];
          pendientes.set(
            fila.perfil,
            lista.filter(
              (par) =>
                par.origenId !== fila.origenId ||
                par.destinoId !== fila.destinoId,
            ),
          );
        }
        return { insertados, actualizados };
      },
    ),
    listarParesSinTrazo: jest.fn(async () => [] as ParTraslado[]),
    contarParesSinTrazo: jest.fn(async () => 0),
    guardarTrazo: jest.fn(async () => true),
    cobertura: jest.fn(async () => []),
    obtener: jest.fn(async () => null),
  };
  return { repo, filas };
}

function crearClienteFalso(opciones: {
  fallarBloqueMultiple?: boolean;
  fallarSiempre?: boolean;
} = {}) {
  const llamadas: Array<{
    perfil: PerfilTraslado;
    origenes: Coordenada[];
    destinos: Coordenada[];
  }> = [];

  return {
    llamadas,
    matriz: jest.fn(
      async (peticion: {
        perfil: PerfilTraslado;
        origenes: Coordenada[];
        destinos: Coordenada[];
      }) => {
        llamadas.push(peticion);
        if (opciones.fallarSiempre) {
          throw new ErrorValhalla('Valhalla caído');
        }
        if (
          opciones.fallarBloqueMultiple &&
          peticion.origenes.length > 1 &&
          peticion.destinos.length > 1
        ) {
          throw new ErrorValhalla('sin enlace en el bloque');
        }
        return peticion.origenes.flatMap((origen, desde) =>
          peticion.destinos.map((destino, hasta) => ({
            desde,
            hasta,
            distanciaM:
              Math.abs(origen.lat - destino.lat) * 100_000 +
              Math.abs(origen.lng - destino.lng) * 100_000,
            duracionS: 600,
          })),
        );
      },
    ),
    ruta: jest.fn(async () => {
      if (opciones.fallarSiempre) {
        throw new ErrorValhalla('Valhalla caído');
      }
      return {
        distanciaM: 1000,
        duracionS: 120,
        polyline: '??AE',
        coordenadas: [
          { lat: 21.8, lng: -102.7 },
          { lat: 21.9, lng: -102.6 },
        ],
      };
    }),
  };
}

describe('TrasladosService (worker)', () => {
  it('escribe los pares de la cola y una segunda corrida no recalcula', async () => {
    const pendientes = new Map<PerfilTraslado, ParTraslado[]>([
      [
        'auto',
        [
          { origenId: 'p1', destinoId: 'p2' },
          { origenId: 'p1', destinoId: 'p3' },
        ],
      ],
    ]);
    const { repo, filas } = crearRepositorioFalso(pendientes);
    const cliente = crearClienteFalso();
    const servicio = new TrasladosService(
      repo as unknown as TrasladoRepository,
      cliente as unknown as ClienteValhalla,
      { versionRed: 'osm-test' },
    );

    const primera = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(primera.escritos).toBe(2);
    expect(primera.errores).toEqual([]);
    expect(filas.size).toBe(2);
    expect(repo.upsertMatriz).toHaveBeenLastCalledWith(
      expect.any(Array),
      'osm-test',
    );

    const segunda = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(segunda.escritos).toBe(0);
    expect(repo.upsertMatriz).toHaveBeenCalledTimes(1);
  });

  it('reintenta por origen cuando el bloque completo falla', async () => {
    const pendientes = new Map<PerfilTraslado, ParTraslado[]>([
      [
        'auto',
        [
          { origenId: 'p1', destinoId: 'p2' },
          { origenId: 'p1', destinoId: 'p3' },
          { origenId: 'p2', destinoId: 'p3' },
        ],
      ],
    ]);
    const { repo, filas } = crearRepositorioFalso(pendientes);
    const cliente = crearClienteFalso({ fallarBloqueMultiple: true });
    const servicio = new TrasladosService(
      repo as unknown as TrasladoRepository,
      cliente as unknown as ClienteValhalla,
      { versionRed: 'osm-test' },
    );

    const resultado = await servicio.procesarMatriz({ perfiles: ['auto'] });

    expect(resultado.escritos).toBe(3);
    expect(resultado.errores).toEqual([]);
    expect(filas.size).toBe(3);
    // Los reintentos usan una sola fuente por petición.
    for (const llamada of cliente.llamadas.slice(1)) {
      expect(llamada.origenes).toHaveLength(1);
    }
  });

  it('completa con /route los pares cuya celda vino nula', async () => {
    const pendientes = new Map<PerfilTraslado, ParTraslado[]>([
      ['auto', [{ origenId: 'p1', destinoId: 'p2' }]],
    ]);
    const { repo, filas } = crearRepositorioFalso(pendientes);
    const cliente = crearClienteFalso();
    // Matriz sin celdas: el worker debe caer a /route.
    cliente.matriz.mockImplementation(async () => []);
    const servicio = new TrasladosService(
      repo as unknown as TrasladoRepository,
      cliente as unknown as ClienteValhalla,
      { versionRed: 'osm-test' },
    );

    const resultado = await servicio.procesarMatriz({ perfiles: ['auto'] });

    expect(resultado.errores).toEqual([]);
    expect(resultado.escritos).toBe(1);
    expect(cliente.ruta).toHaveBeenCalledWith({
      perfil: 'auto',
      origen: PUNTOS.p1,
      destino: PUNTOS.p2,
    });
    expect(filas.get('auto:p1:p2')).toMatchObject({
      distanciaM: 1000,
      duracionS: 120,
    });
  });

  it('termina y reporta errores si Valhalla falla siempre', async () => {
    const pendientes = new Map<PerfilTraslado, ParTraslado[]>([
      ['auto', [{ origenId: 'p1', destinoId: 'p2' }]],
    ]);
    const { repo } = crearRepositorioFalso(pendientes);
    const cliente = crearClienteFalso({ fallarSiempre: true });
    const servicio = new TrasladosService(
      repo as unknown as TrasladoRepository,
      cliente as unknown as ClienteValhalla,
      { versionRed: 'osm-test' },
    );

    const resultado = await servicio.procesarMatriz({ perfiles: ['auto'] });

    expect(resultado.escritos).toBe(0);
    expect(resultado.errores.length).toBeGreaterThan(0);
    expect(resultado.errores[0].mensaje).toMatch(/Valhalla caído/);
    expect(repo.upsertMatriz).not.toHaveBeenCalled();
  });

  it('solo pide trazos de los pares usados que ya tienen traslado', async () => {
    const pendientes = new Map<PerfilTraslado, ParTraslado[]>();
    const { repo } = crearRepositorioFalso(pendientes);
    repo.listarParesSinTrazo.mockResolvedValueOnce([
      { origenId: 'p1', destinoId: 'p2' },
    ]);
    const cliente = crearClienteFalso();
    const servicio = new TrasladosService(
      repo as unknown as TrasladoRepository,
      cliente as unknown as ClienteValhalla,
      { versionRed: 'osm-test' },
    );

    const resultado = await servicio.procesarPolylines();

    expect(resultado.perfil).toBe('auto');
    expect(resultado.trazos).toBe(1);
    expect(cliente.ruta).toHaveBeenCalledTimes(1);
    expect(cliente.ruta).toHaveBeenCalledWith({
      perfil: 'auto',
      origen: PUNTOS.p1,
      destino: PUNTOS.p2,
    });
    expect(repo.guardarTrazo).toHaveBeenCalledWith({
      origenId: 'p1',
      destinoId: 'p2',
      perfil: 'auto',
      polyline: '??AE',
      wkt: 'LINESTRING(-102.7 21.8, -102.6 21.9)',
    });
  });
});
