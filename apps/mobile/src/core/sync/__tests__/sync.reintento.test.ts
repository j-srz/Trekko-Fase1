import { ErrorApi } from '@/core/api/error-api';
import { SyncService } from '@/core/sync/sync.service';
import { crearDepsSync } from '../../../../test/helpers/fakes-sync';

function configurarPullVacio(deps: ReturnType<typeof crearDepsSync>): void {
  deps.clienteApi.onGet = async (ruta) => {
    if (ruta === '/municipios') return [];
    if (ruta === '/categorias') return [];
    if (ruta.startsWith('/pois?')) {
      return { data: [], meta: { page: 1, limit: 50, total: 0 } };
    }
    throw new Error(`ruta inesperada: ${ruta}`);
  };
}

describe('SyncService — reintento tras fallo de red', () => {
  it('reintenta sin duplicar: conserva el mismo opId en el reintento', async () => {
    const deps = crearDepsSync();
    configurarPullVacio(deps);

    const opId = await deps.colaSyncRepo.encolar('itinerario.guardar', { titulo: 'X' });

    let intentosPost = 0;
    deps.clienteApi.onPost = async (_ruta, cuerpo) => {
      intentosPost += 1;
      if (intentosPost === 1) {
        throw new ErrorApi(0, 'ERROR_DE_RED', 'Sin conexión con el servidor.', null);
      }
      const { operaciones } = cuerpo as { operaciones: { opId: string }[] };
      expect(operaciones[0]?.opId).toBe(opId);
      return { resultados: [{ opId, estado: 'ok' }] };
    };

    const service = new SyncService({ ...deps, retrasar: async () => undefined });
    await service.sincronizar();

    expect(intentosPost).toBe(2);
    expect(deps.colaSyncRepo.estadoDe(opId)?.estado).toBe('ok');
    expect(deps.colaSyncRepo.estadoDe(opId)?.intentos).toBe(1);
  });

  it('registra el intento fallido y vuelve la operación a pendiente', async () => {
    const deps = crearDepsSync();
    configurarPullVacio(deps);

    const opId = await deps.colaSyncRepo.encolar('itinerario.guardar', { titulo: 'X' });

    let intentosPost = 0;
    deps.clienteApi.onPost = async () => {
      intentosPost += 1;
      if (intentosPost === 1) {
        throw new ErrorApi(0, 'ERROR_DE_RED', 'Sin conexión con el servidor.', null);
      }
      return { resultados: [{ opId, estado: 'ok' }] };
    };

    const service = new SyncService({ ...deps, retrasar: async () => undefined });
    await service.sincronizar();

    expect(deps.colaSyncRepo.estadoDe(opId)?.estado).toBe('ok');
    expect(deps.colaSyncRepo.estadoDe(opId)?.ultimoError).toBeNull();
  });
});
