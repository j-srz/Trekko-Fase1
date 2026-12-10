import type { FichaDetalle, Servicio } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import type { PuertoClientePrestador } from '../prestador.service';
import {
  modalidadEfectiva,
  ServiciosService,
  type DatosServicioForm,
} from '../servicios.service';
import { describirError } from '../errores-prestador';

const SERVICIO = {
  id: '55555555-5555-4555-8555-555555555555',
  prestadorId: '11111111-1111-4111-8111-111111111111',
  lugarId: null,
  nombre: 'Tour del centro',
  clase: 'tour',
  modalidad: 'punto_encuentro',
  precio: 250,
  unidadPrecio: 'persona',
  duracionMin: 90,
  estado: 'publicado',
  esEjemplo: false,
} as unknown as Servicio;

function datos(sobre: Partial<DatosServicioForm> = {}): DatosServicioForm {
  return {
    nombre: 'Tour del centro',
    descripcion: 'Recorrido guiado',
    clase: 'tour',
    modalidad: 'punto_encuentro',
    lugarId: null,
    puntoLat: '21.88',
    puntoLng: '-102.29',
    duracionMin: '90',
    duracionMax: '120',
    precio: '250',
    unidadPrecio: 'persona',
    capacidad: '12',
    idiomas: 'español, inglés',
    incluye: 'guía, entrada',
    requiereReserva: true,
    temporada: 'todo el año',
    estado: 'publicado',
    telefono: '+524491234567',
    whatsapp: '',
    ...sobre,
  };
}

function clienteFalso(sobre: Partial<PuertoClientePrestador> = {}): PuertoClientePrestador {
  return {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    ...sobre,
  };
}

describe('ServiciosService', () => {
  it('fuerza la modalidad en_sitio en una renta', () => {
    expect(modalidadEfectiva('renta', 'punto_encuentro')).toBe('en_sitio');
    expect(modalidadEfectiva('tour', 'punto_encuentro')).toBe('punto_encuentro');
  });

  it('una renta sin lugar es inválida y una con lugar se envía en sitio', async () => {
    const servicio = new ServiciosService({ cliente: clienteFalso() });
    const sinLugar = servicio.validar(
      datos({
        clase: 'renta',
        modalidad: 'punto_encuentro',
        lugarId: null,
      }),
    );
    expect(sinLugar.lugarId).toBeDefined();

    const post = jest.fn().mockResolvedValue(SERVICIO);
    const conCliente = new ServiciosService({ cliente: clienteFalso({ post }) });
    const conLugar = datos({
      clase: 'renta',
      modalidad: 'punto_encuentro',
      lugarId: '44444444-4444-4444-8444-444444444444',
    });
    expect(conCliente.validar(conLugar)).toEqual({});

    await conCliente.crear(conLugar);

    expect(post).toHaveBeenCalledWith(
      '/servicios',
      expect.objectContaining({
        clase: 'renta',
        modalidad: 'en_sitio',
        lugarId: '44444444-4444-4444-8444-444444444444',
        puntoEncuentro: null,
      }),
    );
  });

  it('valida el punto de encuentro y los números', () => {
    const servicio = new ServiciosService({ cliente: clienteFalso() });
    const errores = servicio.validar(
      datos({
        puntoLat: '',
        puntoLng: '',
        precio: '-1',
        capacidad: '0',
        duracionMin: '0',
      }),
    );
    expect(errores.puntoEncuentro).toBeDefined();
    expect(errores.precio).toBeDefined();
    expect(errores.capacidad).toBeDefined();
    expect(errores.duracionMin).toBeDefined();
  });

  it('lista solo los servicios del prestador', async () => {
    const get = jest.fn().mockResolvedValue({ data: [SERVICIO], meta: { page: 1, limit: 50, total: 1 } });
    const servicio = new ServiciosService({ cliente: clienteFalso({ get }) });

    await expect(servicio.listarDePrestador(SERVICIO.prestadorId)).resolves.toEqual([
      SERVICIO,
    ]);
    expect(get).toHaveBeenCalledWith(
      `/servicios?prestadorId=${SERVICIO.prestadorId}&limit=50`,
    );
  });

  it('obtiene el servicio desde GET /fichas/:id y devuelve null en 404', async () => {
    const get = jest.fn().mockResolvedValue({ servicio: SERVICIO } as FichaDetalle);
    const servicio = new ServiciosService({ cliente: clienteFalso({ get }) });
    await expect(servicio.obtener(SERVICIO.id)).resolves.toEqual(SERVICIO);

    const ausente = new ServiciosService({
      cliente: clienteFalso({
        get: jest.fn().mockRejectedValue(new ErrorApi(404, 'NO_ENCONTRADO', 'No', null)),
      }),
    });
    await expect(ausente.obtener(SERVICIO.id)).resolves.toBeNull();
  });

  it('expone los detalles de un 400 del API', () => {
    const info = describirError(
      new ErrorApi(400, 'DATOS_INVALIDOS', 'Los datos enviados no son válidos.', null, [
        { campo: 'modalidad', mensaje: "La clase 'renta' exige modalidad 'en_sitio'." },
      ]),
    );
    expect(info.mensaje).toContain('no son válidos');
    expect(info.porCampo.modalidad).toContain('renta');
  });
});
