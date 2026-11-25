import type { Ruta } from '@trekko/contracts';

import { CLAVE_META_ULTIMO_SYNC, SyncService } from '../sync.service';
import { crearDepsSync } from '../../../../test/helpers/fakes-sync';

function rutaPublicada(): Ruta {
  return {
    id: 'ruta-1',
    tipo: 'original',
    estado: 'publicada',
    titulo: 'Ruta Originals',
    descripcion: 'Ruta de prueba',
    municipioId: 1,
    autor: { id: 'sistema', nombre: 'Trekko' },
    costoEstimado: 100,
    duracionMin: 120,
    usos: 3,
    paradas: [
      {
        poiId: 'poi-1',
        orden: 1,
        duracionVisitaMin: 60,
        nombre: 'Plaza',
        categoriaSlug: 'atractivo',
        costoPromedio: 0,
      },
    ],
    publicadaEn: '2026-11-24T10:00:00.000Z',
  } as Ruta;
}

function crearEntorno(resultado: unknown) {
  const deps = crearDepsSync();
  const rutaRepo = { reemplazarRutas: jest.fn(async () => undefined) };
  const itinerarioRepo = {
    aplicarResultadoSync: jest.fn(async () => undefined),
  };
  deps.clienteApi.onGet = async (ruta: string) => {
    if (ruta === '/municipios') return [];
    if (ruta === '/categorias') return [];
    if (ruta.startsWith('/pois?')) {
      return { data: [], meta: { page: 1, limit: 50, total: 0 } };
    }
    if (ruta.startsWith('/rutas?')) {
      return { data: [rutaPublicada()], meta: { page: 1, limit: 50, total: 1 } };
    }
    throw new Error(`Ruta inesperada: ${ruta}`);
  };
  deps.clienteApi.onPost = async () => resultado;

  return {
    deps: { ...deps, rutaRepo, itinerarioRepo },
    rutaRepo,
    itinerarioRepo,
  };
}

describe('SyncService — itinerarios y rutas (FRONT-06)', () => {
  it('hace pull de rutas y aplica el id del servidor al itinerario', async () => {
    const { deps, rutaRepo, itinerarioRepo } = crearEntorno({
      resultados: [
        {
          opId: 'op-1',
          estado: 'ok',
          resultado: { itinerarioId: 'srv-1' },
        },
      ],
    });
    await deps.colaSyncRepo.encolar('itinerario.guardar', {});
    const servicio = new SyncService(deps);

    await servicio.sincronizar();

    expect(rutaRepo.reemplazarRutas).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'ruta-1', titulo: 'Ruta Originals' }),
    ]);
    expect(itinerarioRepo.aplicarResultadoSync).toHaveBeenCalledWith(
      'op-1',
      'ok',
      'srv-1',
    );
    expect(deps.metaRepo.obtener(CLAVE_META_ULTIMO_SYNC)).resolves.not.toBeNull();
  });

  it('marca el itinerario como rechazado con el motivo', async () => {
    const { deps, itinerarioRepo } = crearEntorno({
      resultados: [
        {
          opId: 'op-1',
          estado: 'rechazada',
          motivo: 'DATOS_INVALIDOS',
        },
      ],
    });
    await deps.colaSyncRepo.encolar('itinerario.guardar', {});
    const servicio = new SyncService(deps);

    await servicio.sincronizar();

    expect(itinerarioRepo.aplicarResultadoSync).toHaveBeenCalledWith(
      'op-1',
      'rechazada',
      undefined,
      'DATOS_INVALIDOS',
    );
  });

  it('trata duplicada como ok y conserva el resultado original', async () => {
    const { deps, itinerarioRepo } = crearEntorno({
      resultados: [
        {
          opId: 'op-1',
          estado: 'duplicada',
          resultado: { itinerarioId: 'srv-1' },
        },
      ],
    });
    await deps.colaSyncRepo.encolar('itinerario.guardar', {});
    const servicio = new SyncService(deps);

    await servicio.sincronizar();

    expect(itinerarioRepo.aplicarResultadoSync).toHaveBeenCalledWith(
      'op-1',
      'ok',
      'srv-1',
    );
  });
});
