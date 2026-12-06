import type {
  CategoriaPublica,
  ItinerarioPropuesta,
  MunicipioPublico,
  ParametrosItinerario,
} from '@trekko/contracts';

import { ErrorApi } from '@/core/api/error-api';
import type { NuevoItinerarioLocal } from '@/core/db/repositorios';
import {
  ItinerariosService,
  type DependenciasItinerarios,
  type ItinerarioFila,
  type PuertoClienteItinerarios,
  type PuertoItinerarioLocal,
} from '../itinerarios.service';
import type { PoiLocalCandidato } from '../generador-local.service';

const HORARIO: PoiLocalCandidato['horarioJson'] = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const CATEGORIAS: CategoriaPublica[] = [
  {
    id: 1,
    slug: 'atractivo',
    nombre: 'Atractivos',
    tipoGasto: 'acceso',
    icono: null,
  },
];

const POIS: PoiLocalCandidato[] = [
  {
    id: 'poi-1',
    nombre: 'Plaza',
    categoriaSlug: 'atractivo',
    municipioId: 1,
    ubicacionLat: 21.88,
    ubicacionLng: -102.3,
    costoPromedio: 100,
    puntuacionVisible: 5,
    horarioJson: HORARIO,
    duracionVisitaMin: 60,
  },
];

const MUNICIPIOS: MunicipioPublico[] = [
  {
    id: 1,
    clave: 'aguascalientes',
    nombre: 'Aguascalientes',
    esPuebloMagico: false,
    centroide: { lat: 21.88, lng: -102.3 },
  },
];

const PARAMETROS: ParametrosItinerario = {
  municipioId: 1,
  fecha: '2026-11-29',
  duracionHoras: 4,
  presupuestoMxn: 1000,
  intereses: [],
  incluirHospedaje: false,
  permitirDividirDias: false,
  horaInicio: '09:00',
};

function propuesta(
  origen: 'servidor' | 'local' = 'servidor',
): ItinerarioPropuesta {
  return {
    parametros: PARAMETROS,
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
    origen,
  };
}

class FakeItinerarioRepo implements PuertoItinerarioLocal {
  filas = new Map<string, ItinerarioFila>();
  oyentes = new Set<(filas: ItinerarioFila[]) => void>();

  observarTodos(oyente: (filas: ItinerarioFila[]) => void): () => void {
    this.oyentes.add(oyente);
    oyente([...this.filas.values()]);
    return () => {
      this.oyentes.delete(oyente);
    };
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
    this.emitir();
  }

  async eliminar(id: string): Promise<void> {
    this.filas.delete(id);
    this.emitir();
  }

  private emitir(): void {
    for (const oyente of this.oyentes) {
      oyente([...this.filas.values()]);
    }
  }
}

function crearDeps() {
  const cliente = {
    get: jest.fn(async () => ({})),
    post: jest.fn(async () => propuesta('servidor')),
  };
  const cola = {
    encolar: jest.fn(async () => 'op-1'),
    cancelar: jest.fn(async () => undefined),
  };
  const meta = {
    obtener: jest.fn(async () => '2026-11-24T10:00:00.000Z'),
  };
  const deps: DependenciasItinerarios = {
    cliente: cliente as unknown as PuertoClienteItinerarios,
    poiRepo: { obtenerPoisActivos: async () => POIS },
    catalogoRepo: {
      obtenerCategorias: async () => CATEGORIAS,
      obtenerMunicipios: async () => MUNICIPIOS,
    },
    itinerarioRepo: new FakeItinerarioRepo(),
    colaRepo: cola,
    metaRepo: meta,
    dispararSync: jest.fn(async () => undefined),
  };
  return { deps, cliente, cola, meta };
}

describe('ItinerariosService (FRONT-06)', () => {
  it('usa E-12 cuando hay red', async () => {
    const { deps, cliente } = crearDeps();
    const servicio = new ItinerariosService(deps);

    const resultado = await servicio.generar(PARAMETROS, true);

    expect(cliente.post).toHaveBeenCalledWith(
      '/itinerarios/generar',
      PARAMETROS,
    );
    expect(resultado.propuesta.origen).toBe('servidor');
    expect(resultado.candidatos).toBe(0);
  });

  it('genera localmente sin conexión y usa la fecha del último sync', async () => {
    const { deps, cliente } = crearDeps();
    const servicio = new ItinerariosService(deps);

    const resultado = await servicio.generar(PARAMETROS, false);

    expect(cliente.post).not.toHaveBeenCalled();
    expect(resultado.propuesta.origen).toBe('local');
    expect(resultado.propuesta.datosActualizadosA).toBe(
      '2026-11-24T10:00:00.000Z',
    );
    expect(resultado.candidatos).toBe(1);
  });

  it('cae al generador local si el POST falla por red', async () => {
    const { deps, cliente } = crearDeps();
    cliente.post.mockRejectedValueOnce(
      new ErrorApi(0, 'ERROR_DE_RED', 'sin red', null),
    );
    const servicio = new ItinerariosService(deps);

    const resultado = await servicio.generar(PARAMETROS, true);

    expect(resultado.propuesta.origen).toBe('local');
  });

  it('no oculta errores de validación del servidor', async () => {
    const { deps, cliente } = crearDeps();
    cliente.post.mockRejectedValueOnce(
      new ErrorApi(400, 'DATOS_INVALIDOS', 'inválido', null),
    );
    const servicio = new ItinerariosService(deps);

    await expect(servicio.generar(PARAMETROS, true)).rejects.toMatchObject({
      codigo: 'DATOS_INVALIDOS',
    });
  });

  it('guarda primero en local y encola con el mismo opId; con red dispara sync', async () => {
    const { deps, cola } = crearDeps();
    const servicio = new ItinerariosService(deps);

    const vista = await servicio.guardar(propuesta('servidor'), 'Mi viaje', true);

    expect(cola.encolar).toHaveBeenCalledWith('itinerario.guardar', {
      titulo: 'Mi viaje',
      propuesta: expect.any(Object),
    });
    expect(vista.id).toBe('op-1');
    expect(vista.opId).toBe('op-1');
    expect(vista.estadoSync).toBe('pendiente');
    expect(deps.dispararSync).toHaveBeenCalledTimes(1);
  });

  it('sin red deja el guardado pendiente y no dispara sync', async () => {
    const { deps, cola } = crearDeps();
    const servicio = new ItinerariosService(deps);

    const vista = await servicio.guardar(propuesta('local'), undefined, false);

    expect(cola.encolar).toHaveBeenCalledWith('itinerario.guardar', {
      propuesta: expect.any(Object),
    });
    expect(vista.estadoSync).toBe('pendiente');
    expect(deps.dispararSync).not.toHaveBeenCalled();
  });

  it('al eliminar un itinerario sincronizado encola itinerario.eliminar', async () => {
    const { deps, cola } = crearDeps();
    const repo = deps.itinerarioRepo as FakeItinerarioRepo;
    repo.filas.set('op-1', {
      id: 'op-1',
      titulo: 'Viaje',
      propuestaJson: propuesta('servidor'),
      creadoEn: 1,
      opId: 'op-1',
      servidorId: 'srv-1',
      estadoSync: 'ok',
      motivoRechazo: null,
    });
    const servicio = new ItinerariosService(deps);

    await servicio.eliminarItinerario('op-1', false);

    expect(cola.encolar).toHaveBeenCalledWith('itinerario.eliminar', {
      itinerarioId: 'srv-1',
    });
    expect(repo.filas.has('op-1')).toBe(false);
  });

  it('al eliminar uno no sincronizado cancela el guardar pendiente', async () => {
    const { deps, cola } = crearDeps();
    const repo = deps.itinerarioRepo as FakeItinerarioRepo;
    repo.filas.set('op-2', {
      id: 'op-2',
      titulo: 'Viaje',
      propuestaJson: propuesta('local'),
      creadoEn: 1,
      opId: 'op-2',
      servidorId: null,
      estadoSync: 'pendiente',
      motivoRechazo: null,
    });
    const servicio = new ItinerariosService(deps);

    await servicio.eliminarItinerario('op-2', false);

    expect(cola.cancelar).toHaveBeenCalledWith('op-2');
    expect(cola.encolar).not.toHaveBeenCalled();
    expect(repo.filas.has('op-2')).toBe(false);
  });

  it('observa la lista y normaliza estados antiguos a ok', async () => {
    const { deps } = crearDeps();
    const repo = deps.itinerarioRepo as FakeItinerarioRepo;
    repo.filas.set('op-1', {
      id: 'op-1',
      titulo: 'Viaje',
      propuestaJson: propuesta('servidor'),
      creadoEn: 1,
      opId: 'op-1',
      servidorId: 'srv-1',
      estadoSync: null,
      motivoRechazo: null,
    });
    const servicio = new ItinerariosService(deps);

    const vista = await servicio.obtenerItinerario('op-1');
    expect(vista?.estadoSync).toBe('ok');
  });
});
