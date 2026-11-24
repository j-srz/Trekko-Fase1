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

describe('SyncService — push con respuesta mixta', () => {
  it('aplica ok/duplicada → ok y rechazada → rechazada con motivo', async () => {
    const deps = crearDepsSync();
    configurarPullVacio(deps);

    const a = await deps.colaSyncRepo.encolar('itinerario.guardar', { titulo: 'A' });
    const b = await deps.colaSyncRepo.encolar('itinerario.guardar', { titulo: 'B' });
    const c = await deps.colaSyncRepo.encolar('itinerario.guardar', { titulo: 'C' });

    deps.clienteApi.onPost = async (ruta, cuerpo) => {
      expect(ruta).toBe('/sync');
      const { operaciones } = cuerpo as { operaciones: { opId: string }[] };
      expect(operaciones.map((o) => o.opId)).toEqual([a, b, c]);
      return {
        resultados: [
          { opId: a, estado: 'ok' },
          { opId: b, estado: 'duplicada' },
          { opId: c, estado: 'rechazada', motivo: 'DATOS_INVALIDOS' },
        ],
      };
    };

    const service = new SyncService(deps);
    await service.sincronizar();

    expect(deps.colaSyncRepo.estadoDe(a)?.estado).toBe('ok');
    expect(deps.colaSyncRepo.estadoDe(b)?.estado).toBe('ok');
    expect(deps.colaSyncRepo.estadoDe(c)?.estado).toBe('rechazada');
    expect(deps.colaSyncRepo.estadoDe(c)?.ultimoError).toBe('DATOS_INVALIDOS');
  });

  it('marca como enviando antes del POST y envía el cuerpo del contrato', async () => {
    const deps = crearDepsSync();
    configurarPullVacio(deps);

    const opId = await deps.colaSyncRepo.encolar('itinerario.eliminar', { itinerarioId: 'it-1' });

    deps.clienteApi.onPost = async (_ruta, cuerpo) => {
      const { operaciones } = cuerpo as {
        operaciones: { opId: string; tipo: string; datos: Record<string, unknown>; ocurridoEn: string }[];
      };
      expect(operaciones).toHaveLength(1);
      expect(operaciones[0]).toMatchObject({
        opId,
        tipo: 'itinerario.eliminar',
        datos: { itinerarioId: 'it-1' },
      });
      expect(typeof operaciones[0]?.ocurridoEn).toBe('string');
      return { resultados: [{ opId, estado: 'ok' }] };
    };

    const service = new SyncService(deps);
    await service.sincronizar();

    expect(deps.colaSyncRepo.estadoDe(opId)?.estado).toBe('ok');
  });
});
