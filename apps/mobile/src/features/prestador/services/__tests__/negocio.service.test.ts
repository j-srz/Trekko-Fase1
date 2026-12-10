import type { Lugar, NegocioPropio } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import {
  NegocioService,
  type DatosNegocioForm,
} from '../negocio.service';
import type { PuertoClientePrestador } from '../prestador.service';

const NEGOCIO = {
  id: '33333333-3333-4333-8333-333333333333',
  nombre: 'Casa Trekko',
  categoria: { id: 2, slug: 'hospedaje', nombre: 'Hospedaje' },
  contacto: { telefono: '+524491234567' },
  verificado: true,
  propietarioId: '22222222-2222-4222-8222-222222222222',
  prestadorId: '11111111-1111-4111-8111-111111111111',
  suscripcion: {
    plan: 'premium',
    estado: 'activa',
    vigenciaInicio: '2026-01-01',
    vigenciaFin: '2026-12-31',
  },
  creadoEn: '2026-12-09T00:00:00.000Z',
  actualizadoEn: '2026-12-09T00:00:00.000Z',
} as unknown as NegocioPropio;

const LUGAR = {
  id: '44444444-4444-4444-8444-444444444444',
  nombre: 'Terraza',
  estado: 'publicado',
} as unknown as Lugar;

function clienteFalso(sobre: Partial<PuertoClientePrestador> = {}): PuertoClientePrestador {
  return {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    ...sobre,
  };
}

describe('NegocioService', () => {
  it('trata 403/404 de /negocios/mio como lista vacía', async () => {
    for (const status of [403, 404]) {
      const servicio = new NegocioService({
        cliente: clienteFalso({
          get: jest.fn().mockRejectedValue(new ErrorApi(status, 'SIN_PERMISO', 'No', null)),
        }),
      });
      await expect(servicio.listarMios()).resolves.toEqual([]);
    }
  });

  it('devuelve los negocios con suscripción nula o activa', async () => {
    const sinSuscripcion = { ...NEGOCIO, suscripcion: null };
    const get = jest.fn().mockResolvedValue([sinSuscripcion, NEGOCIO]);
    const servicio = new NegocioService({ cliente: clienteFalso({ get }) });

    const negocios = await servicio.listarMios();

    expect(get).toHaveBeenCalledWith('/negocios/mio');
    expect(negocios[0]?.suscripcion).toBeNull();
    expect(negocios[1]?.suscripcion?.estado).toBe('activa');
  });

  it('crea el negocio con contacto normalizado', async () => {
    const post = jest.fn().mockResolvedValue(NEGOCIO);
    const servicio = new NegocioService({ cliente: clienteFalso({ post }) });
    const datos: DatosNegocioForm = {
      nombre: '  Casa Trekko ',
      categoriaSlug: 'hospedaje',
      telefono: '+524491234567',
      whatsapp: '',
    };

    await servicio.crear(datos);

    expect(post).toHaveBeenCalledWith('/negocios', {
      nombre: 'Casa Trekko',
      categoriaSlug: 'hospedaje',
      contacto: { telefono: '+524491234567' },
    });
  });

  it('edita solo nombre y contacto (PATCH /negocios/:id)', async () => {
    const patch = jest.fn().mockResolvedValue(NEGOCIO);
    const servicio = new NegocioService({ cliente: clienteFalso({ patch }) });

    await servicio.actualizar(NEGOCIO.id, {
      nombre: 'Casa nueva',
      telefono: '',
      whatsapp: '',
    });

    expect(patch).toHaveBeenCalledWith(`/negocios/${NEGOCIO.id}`, {
      nombre: 'Casa nueva',
    });
  });

  it('lista, crea y edita lugares con las rutas del contrato', async () => {
    const get = jest.fn().mockResolvedValue([LUGAR]);
    const post = jest.fn().mockResolvedValue(LUGAR);
    const patch = jest.fn().mockResolvedValue(LUGAR);
    const servicio = new NegocioService({
      cliente: clienteFalso({ get, post, patch }),
    });

    await servicio.listarLugares(NEGOCIO.id);
    await servicio.crearLugar(NEGOCIO.id, {
      nombre: 'Terraza',
      categoriaSlug: 'atractivo',
      municipioId: 1,
      lat: 21.88,
      lng: -102.29,
    });
    await servicio.actualizarLugar(LUGAR.id, { nombre: 'Terraza nueva' });

    expect(get).toHaveBeenCalledWith(`/negocios/${NEGOCIO.id}/lugares`);
    expect(post).toHaveBeenCalledWith(
      `/negocios/${NEGOCIO.id}/lugares`,
      expect.objectContaining({ nombre: 'Terraza' }),
    );
    expect(patch).toHaveBeenCalledWith(`/lugares/${LUGAR.id}`, {
      nombre: 'Terraza nueva',
    });
  });
});
