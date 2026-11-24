import { SyncService } from '@/core/sync/sync.service';
import { crearDepsSync } from '../../../../test/helpers/fakes-sync';

describe('SyncService — candado de sincronización', () => {
  it('un solo sync a la vez: las llamadas concurrentes comparten la misma promesa', async () => {
    const deps = crearDepsSync();
    let peticiones = 0;
    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios') {
        peticiones += 1;
        return [];
      }
      if (ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    const service = new SyncService(deps);

    const primera = service.sincronizar();
    const segunda = service.sincronizar();
    const tercera = service.sincronizar();

    // El candado devuelve la misma promesa a los llamadores concurrentes.
    expect(segunda).toBe(primera);
    expect(tercera).toBe(primera);

    await Promise.all([primera, segunda, tercera]);

    expect(peticiones).toBe(1);
  });

  it('libera el candado al terminar: un nuevo sync vuelve a ejecutar', async () => {
    const deps = crearDepsSync();
    let peticiones = 0;
    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios') {
        peticiones += 1;
        return [];
      }
      if (ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    const service = new SyncService(deps);

    await service.sincronizar();
    await service.sincronizar();

    expect(peticiones).toBe(2);
  });
});
