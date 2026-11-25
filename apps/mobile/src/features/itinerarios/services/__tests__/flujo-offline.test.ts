import type { ItinerarioPropuesta } from '@trekko/contracts';

import type { NuevoItinerarioLocal } from '@/core/db/repositorios';
import { SyncService } from '@/core/sync/sync.service';

import { crearDepsSync, FakeColaSyncRepo } from '../../../../../test/helpers/fakes-sync';
import {
  ItinerariosService,
  type DependenciasItinerarios,
  type ItinerarioFila,
  type PuertoItinerarioLocal,
} from '../itinerarios.service';

const PROPUESTA: ItinerarioPropuesta = {
  parametros: {
    municipioId: 1,
    fecha: '2026-12-01',
    duracionHoras: 4,
    presupuestoMxn: 1000,
    intereses: [],
    incluirHospedaje: false,
    permitirDividirDias: false,
    horaInicio: '09:00',
  },
  dias: [],
  costoTotalMxn: 100,
  duracionTotalMin: 60,
  desglose: {
    accesos: 100,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  },
  dentroDePresupuesto: true,
  advertencias: [],
  sugerencias: [],
  origen: 'local',
};

class RepoItinerarios implements PuertoItinerarioLocal {
  filas = new Map<string, ItinerarioFila>();

  observarTodos(oyente: (filas: ItinerarioFila[]) => void): () => void {
    oyente([...this.filas.values()]);
    return () => undefined;
  }

  async obtenerTodos(): Promise<ItinerarioFila[]> {
    return [...this.filas.values()];
  }

  async obtener(id: string): Promise<ItinerarioFila | null> {
    return this.filas.get(id) ?? null;
  }

  async crear(itinerario: NuevoItinerarioLocal): Promise<void> {
    this.filas.set(itinerario.id, {
      id: itinerario.id,
      titulo: itinerario.titulo,
      propuestaJson: itinerario.propuesta,
      creadoEn: itinerario.creadoEn,
      opId: itinerario.opId,
      servidorId: itinerario.servidorId,
      estadoSync: itinerario.estadoSync,
      motivoRechazo: itinerario.motivoRechazo,
    });
  }

  async eliminar(id: string): Promise<void> {
    this.filas.delete(id);
  }

  async aplicarResultadoSync(
    opId: string,
    estado: 'ok' | 'rechazada',
    servidorId?: string,
    motivo?: string,
  ): Promise<void> {
    const fila = this.filas.get(opId);
    if (!fila) {
      return;
    }
    fila.estadoSync = estado;
    fila.servidorId = servidorId ?? fila.servidorId;
    fila.motivoRechazo = estado === 'rechazada' ? motivo ?? null : null;
  }
}

describe('flujo offline de itinerarios (FRONT-06)', () => {
  it('guarda offline, sincroniza una sola vez y marca el estado ok', async () => {
    const depsSync = crearDepsSync();
    const cola = depsSync.colaSyncRepo as FakeColaSyncRepo;
    const repo = new RepoItinerarios();

    const deps: DependenciasItinerarios = {
      cliente: depsSync.clienteApi,
      poiRepo: { obtenerPoisActivos: async () => [] },
      catalogoRepo: {
        obtenerCategorias: async () => [],
        obtenerMunicipios: async () => [],
      },
      itinerarioRepo: repo,
      colaRepo: cola,
      metaRepo: depsSync.metaRepo,
      dispararSync: async () => undefined,
    };
    const servicio = new ItinerariosService(deps);
    const sync = new SyncService({ ...depsSync, itinerarioRepo: repo });

    depsSync.clienteApi.onGet = async (ruta: string) => {
      if (ruta === '/municipios') return [];
      if (ruta === '/categorias') return [];
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`Ruta inesperada: ${ruta}`);
    };
    depsSync.clienteApi.onPost = async () => ({
      resultados: [
        {
          opId: 'op-1',
          estado: 'ok',
          resultado: { itinerarioId: 'srv-1' },
        },
      ],
    });

    const guardado = await servicio.guardar(PROPUESTA, 'Viaje', false);
    expect(guardado.estadoSync).toBe('pendiente');

    await sync.sincronizar();
    const fila = await repo.obtener('op-1');
    expect(fila?.estadoSync).toBe('ok');
    expect(fila?.servidorId).toBe('srv-1');

    // Un segundo sync no reenvía la operación ya confirmada.
    await sync.sincronizar();
    expect(depsSync.clienteApi.posts).toHaveLength(1);
  });
});
