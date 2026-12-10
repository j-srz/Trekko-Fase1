import type { PrestadorPropio } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import {
  PrestadorService,
  type PuertoClientePrestador,
} from '../prestador.service';
import {
  esSinPerfil,
  esTarifaBaseDuplicada,
  describirError,
} from '../errores-prestador';
import type { DatosPrestadorForm } from '../../types';

const PRESTADOR: PrestadorPropio = {
  id: '11111111-1111-4111-8111-111111111111',
  usuarioId: '22222222-2222-4222-8222-222222222222',
  tipo: 'persona',
  nombre: 'Ana Guía',
  descripcion: 'Rutas por el centro',
  telefono: '+524491234567',
  whatsapp: null,
  correoContacto: null,
  sitioWeb: null,
  instagram: null,
  idiomas: ['español'],
  verificado: false,
  estado: 'activo',
  creadoEn: '2026-12-09T00:00:00.000Z',
  actualizadoEn: '2026-12-09T00:00:00.000Z',
};

const DATOS: DatosPrestadorForm = {
  tipo: 'persona',
  nombre: '  Ana Guía  ',
  descripcion: ' Rutas por el centro ',
  telefono: '+524491234567',
  whatsapp: '',
  correoContacto: '',
  sitioWeb: '',
  instagram: '',
  idiomas: 'español, inglés',
};

function clienteFalso(sobre: Partial<PuertoClientePrestador> = {}): PuertoClientePrestador {
  return {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    ...sobre,
  };
}

describe('PrestadorService', () => {
  it('mapea 404 y 403 de /prestadores/mio a «sin perfil»', async () => {
    for (const status of [404, 403]) {
      const servicio = new PrestadorService({
        cliente: clienteFalso({
          get: jest.fn().mockRejectedValue(
            new ErrorApi(status, 'NO_ENCONTRADO', 'Sin perfil', null),
          ),
        }),
      });

      await expect(servicio.obtenerMio()).resolves.toBeNull();
    }
  });

  it('devuelve el perfil cuando existe', async () => {
    const get = jest.fn().mockResolvedValue(PRESTADOR);
    const servicio = new PrestadorService({ cliente: clienteFalso({ get }) });

    await expect(servicio.obtenerMio()).resolves.toEqual(PRESTADOR);
    expect(get).toHaveBeenCalledWith('/prestadores/mio');
  });

  it('crea con el cuerpo del contrato y normaliza idiomas', async () => {
    const post = jest.fn().mockResolvedValue(PRESTADOR);
    const servicio = new PrestadorService({ cliente: clienteFalso({ post }) });

    await servicio.crear(DATOS);

    expect(post).toHaveBeenCalledWith('/prestadores', {
      tipo: 'persona',
      nombre: 'Ana Guía',
      descripcion: 'Rutas por el centro',
      telefono: '+524491234567',
      idiomas: ['español', 'inglés'],
    });
  });

  it('actualiza sin enviar verificado ni estado', async () => {
    const patch = jest.fn().mockResolvedValue(PRESTADOR);
    const servicio = new PrestadorService({ cliente: clienteFalso({ patch }) });

    await servicio.actualizar(DATOS);

    const llamada = (patch as jest.Mock).mock.calls[0] as [
      string,
      Record<string, unknown>,
    ];
    const cuerpo = llamada[1];
    expect(llamada[0]).toBe('/prestadores/mio');
    expect(cuerpo).not.toHaveProperty('verificado');
    expect(cuerpo).not.toHaveProperty('estado');
    expect(cuerpo.whatsapp).toBeNull();
  });

  it('conserva los detalles de un 400 y detecta conflictos de tarifa base', () => {
    const error = new ErrorApi(400, 'DATOS_INVALIDOS', 'Datos inválidos', null, [
      { campo: 'telefono', mensaje: 'Teléfono inválido.' },
    ]);
    const info = describirError(error);
    expect(info.mensaje).toBe('Datos inválidos');
    expect(info.porCampo.telefono).toBe('Teléfono inválido.');

    const conflicto = new ErrorApi(
      409,
      'OPERACION_DUPLICADA',
      'La ficha ya tiene una tarifa base.',
      null,
    );
    expect(esTarifaBaseDuplicada(conflicto)).toBe(true);
    expect(describirError(conflicto).mensaje).toContain('tarifa base');
    expect(esSinPerfil(new ErrorApi(403, 'SIN_PERMISO', 'No', null))).toBe(true);
  });
});
