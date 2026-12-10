/**
 * Equivalente ejecutable del E2E de Fase 1 (FRONT-07, tarea 6).
 *
 * Recorre la misma secuencia que `qa/e2e/01…03` sin dispositivo ni red:
 * registro → ver POI → contacto → generar itinerario → guardar offline →
 * sincronizar. Usa los servicios reales con puertos en memoria.
 */
import type {
  CategoriaPublica,
  Horario,
  ItinerarioPropuesta,
  MunicipioPublico,
  ParametrosItinerario,
  PoiDetalle,
  RespuestaAuth,
  Rol,
} from '@trekko/contracts';

import { SyncService } from '@/core/sync/sync.service';

import { AuthService } from '@/features/auth/services/auth.service';
import { enlacesDeContacto } from '@/features/catalogo/services/enlaces';
import {
  CatalogoService,
  type PuertoPoiLocal,
} from '@/features/catalogo/services/catalogo.service';

import {
  crearDepsSync,
  FakeColaSyncRepo,
} from '../../../../../test/helpers/fakes-sync';
import type { PoiLocalCandidato } from '../generador-local.service';
import {
  ItinerariosService,
  type DependenciasItinerarios,
  type ItinerarioFila,
  type PuertoItinerarioLocal,
} from '../itinerarios.service';

const HORARIO: Horario = {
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
  {
    id: 2,
    slug: 'restaurante',
    nombre: 'Restaurantes',
    tipoGasto: 'comida',
    icono: null,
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
  fecha: '2026-12-01',
  duracionHoras: 4,
  presupuestoMxn: 800,
  intereses: [],
  incluirHospedaje: false,
  permitirDividirDias: false,
  horaInicio: '09:00',
};

const CANDIDATOS: PoiLocalCandidato[] = [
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
  {
    id: 'poi-2',
    nombre: 'Fonda',
    categoriaSlug: 'restaurante',
    municipioId: 1,
    ubicacionLat: 21.89,
    ubicacionLng: -102.29,
    costoPromedio: 200,
    puntuacionVisible: 4,
    horarioJson: HORARIO,
    duracionVisitaMin: 60,
  },
];

const DETALLE: PoiDetalle = {
  id: 'poi-1',
  nombre: 'Plaza',
  categoria: { id: 1, slug: 'atractivo', nombre: 'Atractivos' },
  municipioId: 1,
  destinoId: 1,
  esEjemplo: false,
  ubicacion: { lat: 21.88, lng: -102.3 },
  costoPromedio: 100,
  abiertoAhora: true,
  destacado: false,
  puntuacionVisible: 5,
  numResenas: 0,
  enlaces: {},
  descripcion: 'Plaza principal',
  direccion: 'Centro',
  horario: HORARIO,
  contacto: { telefono: '+524491234567', whatsapp: '+524491234567' },
  contactoOrigen: 'lugar',
  fotos: ['https://example.com/foto.jpg'],
  duracionVisitaMin: 60,
  puntoSeguro: true,
  negocio: null,
  resenas: { total: 0, items: [] },
};

function poiModelo(detalle: PoiDetalle) {
  return {
    id: detalle.id,
    nombre: detalle.nombre,
    categoriaId: detalle.categoria.id,
    categoriaSlug: detalle.categoria.slug,
    categoriaNombre: detalle.categoria.nombre,
    municipioId: detalle.municipioId,
    ubicacionLat: detalle.ubicacion.lat,
    ubicacionLng: detalle.ubicacion.lng,
    costoPromedio: detalle.costoPromedio,
    destacado: detalle.destacado,
    puntuacionVisible: detalle.puntuacionVisible,
    numResenas: detalle.numResenas,
    enlacesJson: detalle.enlaces,
    descripcion: null,
    direccion: null,
    horarioJson: null,
    contactoJson: null,
    fotosJson: [],
    duracionVisitaMin: null,
    puntoSeguro: null,
    negocioJson: null,
  };
}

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

  async crear(itinerario: {
    id: string;
    titulo: string | null;
    propuesta: ItinerarioPropuesta;
    creadoEn: number;
    opId: string | null;
    servidorId: string | null;
    estadoSync: string;
    motivoRechazo: string | null;
  }): Promise<void> {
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
    if (fila === undefined) {
      return;
    }
    fila.estadoSync = estado;
    fila.servidorId = servidorId ?? fila.servidorId;
    fila.motivoRechazo = estado === 'rechazada' ? motivo ?? null : null;
  }
}

describe('flujo E2E de Fase 1 (FRONT-07)', () => {
  it('registro → POI → contacto → generar → guardar offline → sincronizar', async () => {
    // 1. Registro (E-01) y sesión persistida.
    const guardarSesion = jest.fn(async () => undefined);
    const rol = 'explorador' as Rol;
    const respuesta: RespuestaAuth = {
      usuario: {
        id: 'u-1',
        nombre: 'Persona E2E',
        correo: 'e2e@trekko.test',
        roles: [rol],
        modoActivo: rol,
        perfilVerificado: false,
      },
      tokens: {
        accessToken: 'access',
        refreshToken: 'refresh',
        accessExpiraEn: '2026-12-01T00:00:00.000Z',
      },
    };
    const auth = new AuthService({
      cliente: {
        post: async function <T>(_ruta: string, _cuerpo?: unknown): Promise<T> {
          return respuesta as T;
        },
        patch: async function <T>(_ruta: string, _cuerpo?: unknown): Promise<T> {
          return respuesta.usuario as T;
        },
      },
      guardarSesion,
      cerrarSesionLocal: jest.fn(async () => undefined),
      obtenerRefreshToken: jest.fn(async () => 'refresh'),
      actualizarUsuario: jest.fn(async () => undefined),
      purgarDatosUsuario: jest.fn(async () => undefined),
    });

    await auth.registrar({
      nombre: ' Persona E2E ',
      correo: 'e2e@trekko.test',
      password: 'secreto123',
      aceptaAviso: true,
    });
    expect(guardarSesion).toHaveBeenCalledWith(respuesta);

    // 2. Ver POI y cachear su ficha.
    const modelo = poiModelo(DETALLE);
    const poiRepo: PuertoPoiLocal = {
      observarPoisActivos: (oyente) => {
        oyente([modelo] as never);
        return () => undefined;
      },
      obtenerPoi: async () => modelo as never,
      guardarDetalle: async (detalle) => {
        Object.assign(modelo, {
          descripcion: detalle.descripcion,
          direccion: detalle.direccion,
          horarioJson: detalle.horario,
          contactoJson: detalle.contacto,
          fotosJson: detalle.fotos,
          duracionVisitaMin: detalle.duracionVisitaMin,
          puntoSeguro: detalle.puntoSeguro,
          negocioJson: detalle.negocio,
        });
      },
    };
    const catalogo = new CatalogoService({
      poiRepo,
      catalogoRepo: {
        obtenerCategorias: async () => CATEGORIAS,
        obtenerMunicipios: async () => MUNICIPIOS,
      },
      metaRepo: { obtener: async () => null },
      cliente: {
        get: async function <T>(_ruta: string): Promise<T> {
          return DETALLE as T;
        },
      },
      sincronizar: async () => undefined,
    });

    const ficha = await catalogo.actualizarPoi('poi-1');
    expect(ficha?.nombre).toBe('Plaza');
    expect(ficha?.descripcion).toBe('Plaza principal');
    expect(ficha?.fotos).toHaveLength(1);

    // 3. Contacto directo: WhatsApp y llamada saneados.
    const contacto = enlacesDeContacto(ficha?.enlaces, ficha?.contacto);
    expect(contacto.whatsapp).toBe('https://wa.me/524491234567');
    expect(contacto.llamada).toBe('tel:+524491234567');

    // 4. Generar itinerario sin conexión (núcleo local).
    const depsSync = crearDepsSync();
    const cola = depsSync.colaSyncRepo as FakeColaSyncRepo;
    const repo = new RepoItinerarios();
    const deps: DependenciasItinerarios = {
      cliente: depsSync.clienteApi,
      poiRepo: { obtenerPoisActivos: async () => CANDIDATOS },
      catalogoRepo: {
        obtenerCategorias: async () => CATEGORIAS,
        obtenerMunicipios: async () => MUNICIPIOS,
      },
      itinerarioRepo: repo,
      colaRepo: cola,
      metaRepo: depsSync.metaRepo,
      dispararSync: async () => undefined,
    };
    const itinerarios = new ItinerariosService(deps);

    const generado = await itinerarios.generar(PARAMETROS, false);
    expect(generado.propuesta.origen).toBe('local');
    expect(generado.propuesta.dias.length).toBeGreaterThan(0);
    expect(generado.propuesta.dentroDePresupuesto).toBe(true);

    // 5. Guardar offline: local + cola pendiente.
    const guardado = await itinerarios.guardar(
      generado.propuesta,
      'Aguascalientes · 2026-12-01',
      false,
    );
    expect(guardado.estadoSync).toBe('pendiente');

    // 6. Sincronizar al recuperar red.
    const sync = new SyncService({ ...depsSync, itinerarioRepo: repo });
    depsSync.clienteApi.onGet = async (ruta: string) => {
      if (ruta === '/municipios') return MUNICIPIOS;
      if (ruta === '/categorias') return CATEGORIAS;
      if (ruta.startsWith('/pois?')) {
        return { data: [], meta: { page: 1, limit: 50, total: 0 } };
      }
      throw new Error(`Ruta inesperada: ${ruta}`);
    };
    depsSync.clienteApi.onPost = async () => ({
      resultados: [
        {
          opId: guardado.opId,
          estado: 'ok',
          resultado: { itinerarioId: 'srv-1' },
        },
      ],
    });

    await sync.sincronizar();

    const fila = await repo.obtener(guardado.id);
    expect(fila?.estadoSync).toBe('ok');
    expect(fila?.servidorId).toBe('srv-1');
    expect(depsSync.clienteApi.posts).toHaveLength(1);
  });
});
