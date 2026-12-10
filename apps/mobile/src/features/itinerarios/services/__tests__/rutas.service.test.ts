import type {
  Horario,
  ItinerarioPropuesta,
} from '@trekko/contracts';

import { ErrorApi } from '@/core/api/error-api';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'uuid-ruta',
}));

import type { Ruta, RutaParada } from '@/core/db/modelos';
import type { NuevoItinerarioLocal } from '@/core/db/repositorios';
import type { ServicioItinerarios } from '../itinerarios.service';
import {
  ErrorRutaNoEncontrada,
  RutasService,
  type DependenciasRutas,
  type PuertoClienteRutas,
  type PuertoRutaLocal,
} from '../rutas.service';
import type { ItinerarioVista } from '../../types';
import type { PoiLocalCandidato } from '../generador-local.service';

const HORARIO: Horario = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const POIS: PoiLocalCandidato[] = [
  {
    id: 'poi-1',
    nombre: 'Plaza',
    categoriaSlug: 'atractivo',
    municipioId: 1,
    ubicacionLat: 21.88,
    ubicacionLng: -102.3,
    costoPromedio: 0,
    puntuacionVisible: 5,
    horarioJson: HORARIO,
    duracionVisitaMin: 60,
  },
  {
    id: 'poi-2',
    nombre: 'Mirador',
    categoriaSlug: 'atractivo',
    municipioId: 1,
    ubicacionLat: 21.9,
    ubicacionLng: -102.3,
    costoPromedio: 50,
    puntuacionVisible: 4,
    horarioJson: HORARIO,
    duracionVisitaMin: 90,
  },
];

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
  origen: 'servidor',
};

function rutaModelo(id = 'ruta-1'): Ruta {
  return {
    id,
    tipo: 'original',
    estado: 'publicada',
    titulo: 'Ruta Originals',
    descripcion: 'Una ruta de prueba',
    municipioId: 1,
    costoEstimado: 100,
    duracionMin: 150,
    usos: 7,
    autorJson: { id: 'sistema', nombre: 'Trekko' },
    publicadaEn: Date.parse('2026-11-24T10:00:00.000Z'),
  } as unknown as Ruta;
}

function paradaModelo(poiId: string, orden: number, duracion: number): RutaParada {
  return {
    id: `p-${orden}`,
    rutaId: 'ruta-1',
    poiId,
    orden,
    duracionVisitaMin: duracion,
    nombre: poiId === 'poi-1' ? 'Plaza' : 'Mirador',
    categoriaSlug: 'atractivo',
    costoPromedio: poiId === 'poi-1' ? 0 : 50,
  } as unknown as RutaParada;
}

class FakeRutaRepo implements PuertoRutaLocal {
  rutas = [rutaModelo()];
  paradas = [paradaModelo('poi-1', 1, 60), paradaModelo('poi-2', 2, 90)];
  observa: ((rutas: Ruta[]) => void) | null = null;

  observarRutas(oyente: (rutas: Ruta[]) => void): () => void {
    this.observa = oyente;
    oyente(this.rutas);
    return () => {
      this.observa = null;
    };
  }

  async obtenerRutas(): Promise<Ruta[]> {
    return this.rutas;
  }

  async obtenerRuta(id: string) {
    const ruta = this.rutas.find((item) => item.id === id) ?? null;
    return ruta === null ? null : { ruta, paradas: this.paradas };
  }
}

function crearItinerarios() {
  const registrarLocal = jest.fn(async (datos: NuevoItinerarioLocal): Promise<ItinerarioVista> => ({
    id: datos.id,
    opId: datos.opId,
    servidorId: datos.servidorId,
    titulo: datos.titulo,
    propuesta: datos.propuesta,
    creadoEn: datos.creadoEn,
    estadoSync: datos.estadoSync,
    motivoRechazo: datos.motivoRechazo,
  }));
  const guardar = jest.fn(async (): Promise<ItinerarioVista> => ({
    id: 'op-offline',
    opId: 'op-offline',
    servidorId: null,
    titulo: 'Ruta Originals',
    propuesta: PROPUESTA,
    creadoEn: 1,
    estadoSync: 'pendiente',
    motivoRechazo: null,
  }));
  const servicio = { registrarLocal, guardar } as unknown as ServicioItinerarios;
  return { servicio, registrarLocal, guardar };
}

function crearDeps() {
  const cliente = {
    get: jest.fn(async () => ({})),
    post: jest.fn(async () => ({
      ...PROPUESTA,
      id: 'srv-1',
      titulo: 'Ruta Originals',
      creadoEn: '2026-11-24T10:00:00.000Z',
    })),
  };
  const itinerarios = crearItinerarios();
  const deps: DependenciasRutas = {
    cliente: cliente as unknown as PuertoClienteRutas,
    rutaRepo: new FakeRutaRepo(),
    poiRepo: { obtenerPoisActivos: async () => POIS },
    catalogoRepo: {
      obtenerCategorias: async () => [
        {
          id: 1,
          slug: 'atractivo',
          nombre: 'Atractivos',
          tipoGasto: 'acceso',
          icono: null,
        },
      ],
    },
    metaRepo: { obtener: async () => '2026-11-24T10:00:00.000Z' },
    itinerarios: itinerarios.servicio,
    sincronizar: async () => undefined,
  };
  return { deps, cliente, ...itinerarios };
}

describe('RutasService (FRONT-06)', () => {
  it('con red usa E-19 y guarda localmente con el id del servidor', async () => {
    const { deps, cliente, registrarLocal } = crearDeps();
    const servicio = new RutasService(deps);

    const vista = await servicio.usarRuta('ruta-1', '2026-12-01', '09:00', true);

    expect(cliente.post).toHaveBeenCalledWith(
      '/rutas/ruta-1/copiar',
      expect.objectContaining({
        opId: expect.any(String),
        fecha: '2026-12-01',
        horaInicio: '09:00',
      }),
    );
    expect(registrarLocal).toHaveBeenCalledWith(
      expect.objectContaining({
        servidorId: 'srv-1',
        estadoSync: 'ok',
      }),
    );
    expect(vista.estadoSync).toBe('ok');
  });

  it('sin red calcula localmente y encola el guardado', async () => {
    const { deps, cliente, guardar } = crearDeps();
    const servicio = new RutasService(deps);

    const vista = await servicio.usarRuta('ruta-1', '2026-12-01', '09:00', false);

    expect(cliente.post).not.toHaveBeenCalled();
    expect(guardar).toHaveBeenCalledWith(
      expect.objectContaining({
        origen: 'local',
        parametros: expect.objectContaining({ fecha: '2026-12-01' }),
      }),
      'Ruta Originals',
      false,
    );
    expect(vista.estadoSync).toBe('pendiente');
  });

  it('si E-19 falla por red cae al cálculo local', async () => {
    const { deps, cliente, guardar } = crearDeps();
    cliente.post.mockRejectedValueOnce(
      new ErrorApi(0, 'ERROR_DE_RED', 'sin red', null),
    );
    const servicio = new RutasService(deps);

    await servicio.usarRuta('ruta-1', '2026-12-01', '09:00', true);

    expect(guardar).toHaveBeenCalled();
  });

  it('lanza ErrorRutaNoEncontrada si no hay ruta local ni red', async () => {
    const { deps } = crearDeps();
    (deps.rutaRepo as FakeRutaRepo).rutas = [];
    const servicio = new RutasService(deps);

    await expect(
      servicio.usarRuta('ruta-x', '2026-12-01', '09:00', false),
    ).rejects.toBeInstanceOf(ErrorRutaNoEncontrada);
  });

  it('mapea la ruta local con sus paradas para el detalle offline', async () => {
    const { deps } = crearDeps();
    const servicio = new RutasService(deps);

    const ruta = await servicio.obtenerRuta('ruta-1');

    expect(ruta?.titulo).toBe('Ruta Originals');
    expect(ruta?.paradas).toHaveLength(2);
    expect(ruta?.paradas[0]?.nombre).toBe('Plaza');
    expect(ruta?.paradas[0]?.lat).toBeCloseTo(21.88);
    expect(ruta?.autor.nombre).toBe('Trekko');
  });

  it('con remoto=true adjunta la polyline de GET /rutas/:id sobre la copia local', async () => {
    const { deps, cliente } = crearDeps();
    cliente.get.mockResolvedValueOnce({
      id: 'ruta-1',
      tipo: 'original',
      estado: 'publicada',
      titulo: 'Ruta Originals',
      municipioId: 1,
      autor: { id: 'sistema', nombre: 'Trekko' },
      costoEstimado: 100,
      duracionMin: 150,
      usos: 7,
      paradas: [
        {
          poiId: 'poi-1',
          orden: 1,
          duracionVisitaMin: 60,
          nombre: 'Plaza',
          categoriaSlug: 'atractivo',
          costoPromedio: 0,
          polyline: null,
        },
        {
          poiId: 'poi-2',
          orden: 2,
          duracionVisitaMin: 90,
          nombre: 'Mirador',
          categoriaSlug: 'atractivo',
          costoPromedio: 50,
          polyline: '??AC@B',
        },
      ],
    });
    const servicio = new RutasService(deps);

    const ruta = await servicio.obtenerRuta('ruta-1', { remoto: true });

    expect(cliente.get).toHaveBeenCalledWith('/rutas/ruta-1');
    expect(ruta?.paradas[1]?.polyline).toBe('??AC@B');
    expect(ruta?.paradas[1]?.lat).toBeCloseTo(21.9);
  });

  it('sin copia local consulta GET /rutas/:id para una ruta derivada propia', async () => {
    const { deps, cliente } = crearDeps();
    (deps.rutaRepo as FakeRutaRepo).rutas = [];
    cliente.get.mockResolvedValueOnce({
      id: 'ruta-nueva',
      tipo: 'comunitaria',
      estado: 'borrador',
      titulo: 'Copia propia',
      descripcion: 'Derivada',
      municipioId: 1,
      autor: { id: 'usuario-1', nombre: 'Ana' },
      costoEstimado: 50,
      duracionMin: 60,
      usos: 0,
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
    });
    const servicio = new RutasService(deps);

    const ruta = await servicio.obtenerRuta('ruta-nueva');

    expect(cliente.get).toHaveBeenCalledWith('/rutas/ruta-nueva');
    expect(ruta).toMatchObject({
      id: 'ruta-nueva',
      titulo: 'Copia propia',
      estado: 'borrador',
      tipo: 'comunitaria',
    });
    expect(ruta?.paradas).toHaveLength(1);
  });

  it('deriva una ruta con POST /rutas/:id/derivar', async () => {
    const { deps, cliente } = crearDeps();
    (cliente.post as jest.Mock).mockResolvedValueOnce({
      id: 'ruta-nueva',
      rutaOrigenId: 'ruta-1',
      version: 2,
      esDerivada: true,
      atribucion: 'Basada en la ruta',
      titulo: 'Copia',
      paradas: [],
    });
    const servicio = new RutasService(deps);

    const derivada = await servicio.derivarRuta('ruta-1', 'Copia');

    expect(cliente.post).toHaveBeenCalledWith('/rutas/ruta-1/derivar', {
      titulo: 'Copia',
    });
    expect(derivada.id).toBe('ruta-nueva');
    expect(derivada.atribucion).toBe('Basada en la ruta');
  });
});
