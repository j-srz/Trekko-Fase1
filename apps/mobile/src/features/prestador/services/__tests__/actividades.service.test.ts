import type { Actividad, Lugar, NegocioPropio, PrestadorPropio, Servicio } from '@trekko/contracts';

import {
  ActividadesService,
  type DatosActividadForm,
} from '../actividades.service';
import type { PuertoClientePrestador } from '../prestador.service';

const PRESTADOR = {
  id: '11111111-1111-4111-8111-111111111111',
} as PrestadorPropio;

const NEGOCIO = {
  id: '33333333-3333-4333-8333-333333333333',
} as NegocioPropio;

const LUGAR = { id: '44444444-4444-4444-8444-444444444444' } as Lugar;
const SERVICIO = { id: '55555555-5555-4555-8555-555555555555' } as Servicio;

const PROPIA_LUGAR = {
  id: '66666666-6666-4666-8666-666666666666',
  nombre: 'Caminata',
  lugarId: LUGAR.id,
  servicioId: null,
} as Actividad;

const PROPIA_SERVICIO = {
  id: '77777777-7777-4777-8777-777777777777',
  nombre: 'Taller',
  lugarId: null,
  servicioId: SERVICIO.id,
} as Actividad;

const AJENA = {
  id: '88888888-8888-4888-8888-888888888888',
  nombre: 'De otro',
  lugarId: null,
  servicioId: null,
} as Actividad;

function datos(sobre: Partial<DatosActividadForm> = {}): DatosActividadForm {
  return {
    nombre: 'Caminata',
    descripcion: '',
    modo: 'autoguiada',
    origen: 'lugar',
    lugarId: LUGAR.id,
    servicioId: null,
    dificultad: 'baja',
    duracionMin: '60',
    duracionMax: '',
    temporada: '',
    requiereEquipo: false,
    edadMin: '8',
    costo: '0',
    estado: 'publicado',
    ...sobre,
  };
}

describe('ActividadesService', () => {
  it('lista solo las actividades de mis lugares y servicios', async () => {
    const get = jest.fn(async (ruta: string): Promise<unknown> => {
      if (ruta === '/prestadores/mio') return PRESTADOR;
      if (ruta === '/negocios/mio') return [NEGOCIO];
      if (ruta === `/negocios/${NEGOCIO.id}/lugares`) return [LUGAR];
      if (ruta.startsWith('/servicios?')) {
        return { data: [SERVICIO], meta: { page: 1, limit: 50, total: 1 } };
      }
      if (ruta === '/actividades?limit=50') {
        return {
          data: [PROPIA_LUGAR, PROPIA_SERVICIO, AJENA],
          meta: { page: 1, limit: 50, total: 3 },
        };
      }
      throw new Error(`Ruta inesperada: ${ruta}`);
    }) as unknown as PuertoClientePrestador['get'];

    const servicio = new ActividadesService({
      cliente: { get, post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
    });

    const actividades = await servicio.listarPropias();

    expect(actividades.map((actividad) => actividad.id)).toEqual([
      PROPIA_LUGAR.id,
      PROPIA_SERVICIO.id,
    ]);
  });

  it('valida nombre y referencia obligatoria', () => {
    const servicio = new ActividadesService({
      cliente: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
    });

    const errores = servicio.validar(
      datos({ nombre: '  ', origen: 'lugar', lugarId: null }),
    );

    expect(errores.nombre).toBeDefined();
    expect(errores.origen).toBeDefined();
  });

  it('crea la actividad con lugar y sin servicio', async () => {
    const post = jest.fn().mockResolvedValue(PROPIA_LUGAR);
    const servicio = new ActividadesService({
      cliente: { get: jest.fn(), post, patch: jest.fn(), delete: jest.fn() },
    });

    await servicio.crear(datos());

    expect(post).toHaveBeenCalledWith('/actividades', {
      nombre: 'Caminata',
      modo: 'autoguiada',
      lugarId: LUGAR.id,
      servicioId: null,
      requiereEquipo: false,
      estado: 'publicado',
      dificultad: 'baja',
      duracionMin: 60,
      edadMin: 8,
      costo: 0,
    });
  });
});
