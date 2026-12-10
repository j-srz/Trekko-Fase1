import { SyncService } from '@/core/sync/sync.service';
import { crearDelta, crearDepsSync } from '../../../../test/helpers/fakes-sync';

function configurarPullVacio(deps: ReturnType<typeof crearDepsSync>): void {
  deps.clienteApi.onGet = async (ruta) => {
    if (ruta === '/municipios') return [];
    if (ruta === '/categorias') return [];
    if (ruta.startsWith('/pois?')) {
      return { data: [], meta: { page: 1, limit: 50, total: 0 } };
    }
    throw new Error(`ruta inesperada: ${ruta}`);
  };
  deps.clienteApi.onPost = async () => ({ resultados: [] });
}

describe('SyncService — pull incremental del catálogo', () => {
  it('hace upsert de activos, borra inactivos y avanza la marca de sync', async () => {
    const deps = crearDepsSync();
    const activo = crearDelta({
      id: 'a',
      nombre: 'Activo',
      activo: true,
      esEjemplo: true,
      destinoId: 9,
      actualizadoEn: '2026-11-24T12:00:00.000Z',
    });
    const inactivo = crearDelta({
      id: 'b',
      nombre: 'Inactivo',
      activo: false,
      actualizadoEn: '2026-11-24T13:00:00.000Z',
    });

    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios') return [];
      if (ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        expect(ruta).toContain(
          'actualizadoDesde=1970-01-01T00%3A00%3A00.000Z',
        );
        return { data: [activo, inactivo], meta: { page: 1, limit: 50, total: 2 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    const service = new SyncService(deps);
    await service.sincronizar();

    expect(deps.poiRepo.lotes).toEqual([[activo, inactivo]]);
    expect(deps.poiRepo.lotes[0]?.[0]).toMatchObject({
      esEjemplo: true,
      destinoId: 9,
    });
    expect(deps.poiRepo.upserts).toEqual([activo]);
    expect(deps.poiRepo.eliminados).toEqual(['b']);
    expect(deps.metaRepo.valores.get('pois_actualizado_desde')).toBe('2026-11-24T13:00:00.000Z');
    expect(deps.metaRepo.valores.get('pois_generador_version')).toBe('1');
  });

  it('agrupa los 509 POIs en páginas de hasta 50 deltas', async () => {
    const deps = crearDepsSync();
    const pois = Array.from({ length: 509 }, (_, index) =>
      crearDelta({ id: `poi-${index}`, actualizadoEn: '2026-11-24T12:00:00.000Z' }),
    );

    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios' || ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        const page = Number(ruta.split('page=')[1]?.split('&')[0]);
        const inicio = (page - 1) * 50;
        return {
          data: pois.slice(inicio, inicio + 50),
          meta: { page, limit: 50, total: pois.length },
        };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    await new SyncService(deps).sincronizar();

    expect(deps.poiRepo.lotes.map((lote) => lote.length)).toEqual([
      ...Array.from({ length: 10 }, () => 50),
      9,
    ]);
    expect(deps.poiRepo.upserts).toHaveLength(509);
  });

  it('envía actualizadoDesde en la siguiente sincronización (delta incremental)', async () => {
    const deps = crearDepsSync();
    deps.metaRepo.valores.set('pois_actualizado_desde', '2026-11-24T13:00:00.000Z');
    deps.metaRepo.valores.set('pois_generador_version', '1');

    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios') return [];
      if (ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        expect(ruta).toContain('actualizadoDesde=2026-11-24T13%3A00%3A00.000Z');
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    const service = new SyncService(deps);
    await service.sincronizar();

    // Sin cambios, la marca se conserva intacta.
    expect(deps.metaRepo.valores.get('pois_actualizado_desde')).toBe('2026-11-24T13:00:00.000Z');
  });

  it('reemplaza municipios y categorías con las listas completas del API', async () => {
    const deps = crearDepsSync();
    const municipios = [
      { id: 1, clave: 'aguascalientes', nombre: 'Aguascalientes', esPuebloMagico: false, centroide: { lat: 21.88, lng: -102.29 } },
    ];
    const categorias = [
      { id: 1, slug: 'comida', nombre: 'Comida', tipoGasto: 'comida' as const, icono: null },
    ];

    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios') return municipios;
      if (ruta === '/categorias') return categorias;
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    const service = new SyncService(deps);
    await service.sincronizar();

    expect(deps.catalogoRepo.municipios).toEqual(municipios);
    expect(deps.catalogoRepo.categorias).toEqual(categorias);
  });

  it('no hace push si la cola está vacía', async () => {
    const deps = crearDepsSync();
    configurarPullVacio(deps);

    const service = new SyncService(deps);
    await service.sincronizar();

    expect(deps.clienteApi.posts).toEqual([]);
  });
});
