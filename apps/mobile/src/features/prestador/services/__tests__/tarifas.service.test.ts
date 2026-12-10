import type { Tarifa } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import type { PuertoClientePrestador } from '../prestador.service';
import {
  TarifasService,
  type DatosTarifaForm,
} from '../tarifas.service';
import { describirError, esTarifaBaseDuplicada } from '../errores-prestador';

const TARIFA: Tarifa = {
  id: '99999999-9999-4999-8999-999999999999',
  fichaId: '44444444-4444-4444-8444-444444444444',
  nombre: 'Adulto',
  tipoPersona: 'adulto',
  precio: 120,
  moneda: 'MXN',
  unidad: 'persona',
  condiciones: null,
  vigenciaInicio: null,
  vigenciaFin: null,
  esBase: true,
};

function datos(sobre: Partial<DatosTarifaForm> = {}): DatosTarifaForm {
  return {
    nombre: 'Adulto',
    tipoPersona: 'adulto',
    precio: '120',
    unidad: 'persona',
    condiciones: '',
    vigenciaInicio: '',
    vigenciaFin: '',
    esBase: true,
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

describe('TarifasService', () => {
  it('lista las tarifas de la ficha', async () => {
    const get = jest.fn().mockResolvedValue([TARIFA]);
    const servicio = new TarifasService({ cliente: clienteFalso({ get }) });

    await expect(servicio.listar(TARIFA.fichaId)).resolves.toEqual([TARIFA]);
    expect(get).toHaveBeenCalledWith(`/fichas/${TARIFA.fichaId}/tarifas`);
  });

  it('valida nombre, precio y formato de vigencia', () => {
    const servicio = new TarifasService({ cliente: clienteFalso() });

    expect(servicio.validar(datos()).nombre).toBeUndefined();
    expect(servicio.validar(datos({ nombre: ' ' })).nombre).toBeDefined();
    expect(servicio.validar(datos({ precio: '' })).precio).toBeDefined();
    expect(servicio.validar(datos({ vigenciaInicio: '01/01/2026' })).vigencia).toBeDefined();
  });

  it('crea una tarifa base con el cuerpo del contrato', async () => {
    const post = jest.fn().mockResolvedValue(TARIFA);
    const servicio = new TarifasService({ cliente: clienteFalso({ post }) });

    await servicio.crear(TARIFA.fichaId, datos());

    expect(post).toHaveBeenCalledWith(
      `/fichas/${TARIFA.fichaId}/tarifas`,
      expect.objectContaining({
        nombre: 'Adulto',
        tipoPersona: 'adulto',
        precio: 120,
        moneda: 'MXN',
        unidad: 'persona',
        esBase: true,
      }),
    );
  });

  it('señala el conflicto de tarifa base única (409 OPERACION_DUPLICADA)', async () => {
    const conflicto = new ErrorApi(
      409,
      'OPERACION_DUPLICADA',
      'La ficha ya tiene una tarifa base.',
      null,
    );
    const post = jest.fn().mockRejectedValue(conflicto);
    const servicio = new TarifasService({ cliente: clienteFalso({ post }) });

    await expect(servicio.crear(TARIFA.fichaId, datos())).rejects.toBe(conflicto);
    expect(esTarifaBaseDuplicada(conflicto)).toBe(true);
    expect(describirError(conflicto).mensaje).toContain('Quita la marca');
  });

  it('actualiza y elimina con las rutas del contrato', async () => {
    const patch = jest.fn().mockResolvedValue(TARIFA);
    const eliminar = jest.fn().mockResolvedValue(undefined);
    const servicio = new TarifasService({
      cliente: clienteFalso({ patch, delete: eliminar }),
    });

    await servicio.actualizar(TARIFA.id, datos({ esBase: false }));
    await servicio.eliminar(TARIFA.id);

    expect(patch).toHaveBeenCalledWith(
      `/tarifas/${TARIFA.id}`,
      expect.objectContaining({ esBase: false }),
    );
    expect(eliminar).toHaveBeenCalledWith(`/tarifas/${TARIFA.id}`);
  });
});
