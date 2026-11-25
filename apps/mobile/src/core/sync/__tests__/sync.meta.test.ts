import { SyncService } from '@/core/sync/sync.service';
import { CLAVE_META_ULTIMO_SYNC } from '@/core/sync';

import { crearDepsSync } from '../../../../test/helpers/fakes-sync';

describe('SyncService — marca del último sync (FRONT-04)', () => {
  it('la guarda solo cuando el ciclo pull + push termina bien', async () => {
    const deps = crearDepsSync();
    deps.clienteApi.onGet = async (ruta) => {
      if (ruta === '/municipios' || ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`ruta inesperada: ${ruta}`);
    };
    deps.clienteApi.onPost = async () => ({ resultados: [] });

    await new SyncService(deps).sincronizar();

    const marca = deps.metaRepo.valores.get(CLAVE_META_ULTIMO_SYNC);
    expect(marca).toBeDefined();
    expect(Number.isNaN(Date.parse(marca ?? ''))).toBe(false);
  });
});
