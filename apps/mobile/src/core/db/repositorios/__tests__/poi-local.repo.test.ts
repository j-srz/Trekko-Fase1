import type { Horario } from '@trekko/contracts';

import { database } from '../../database';
import { actualizarFotosResumen, PoiLocalRepo } from '../poi-local.repo';
import { crearDelta } from '../../../../../test/helpers/fakes-sync';

describe('actualizarFotosResumen', () => {
  it('pone la portada primero y conserva las demás fotos sin duplicarla', () => {
    expect(
      actualizarFotosResumen(
        ['https://ejemplo.mx/otra.jpg', 'https://ejemplo.mx/portada.jpg'],
        'https://ejemplo.mx/portada.jpg',
      ),
    ).toEqual([
      'https://ejemplo.mx/portada.jpg',
      'https://ejemplo.mx/otra.jpg',
    ]);
  });

  it('distingue un resumen antiguo sin campo de una ausencia explícita de portada', () => {
    const fotos = ['https://ejemplo.mx/guardada.jpg'];

    expect(actualizarFotosResumen(fotos, undefined)).toBe(fotos);
    expect(actualizarFotosResumen(fotos, null)).toEqual([]);
  });
});

describe('PoiLocalRepo.aplicarDeltas', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('persiste una página con una escritura y un batch', async () => {
    const coleccion = {
      query: jest.fn(() => ({
        fetch: jest.fn(async () => []),
      })),
      prepareCreate: jest.fn(() => ({})),
    };
    const obtenerColeccion = jest
      .spyOn(database, 'get')
      .mockReturnValue(coleccion as never);
    const escribir = jest.spyOn(database, 'write');
    const batch = jest.spyOn(database, 'batch');
    const deltas = Array.from({ length: 50 }, (_, index) =>
      crearDelta({ id: `poi-${index}` }),
    );

    await new PoiLocalRepo().aplicarDeltas(deltas);

    expect(obtenerColeccion).toHaveBeenCalledTimes(1);
    expect(coleccion.prepareCreate).toHaveBeenCalledTimes(50);
    expect(escribir).toHaveBeenCalledTimes(1);
    expect(batch).toHaveBeenCalledTimes(1);
    expect(batch.mock.calls[0]).toHaveLength(50);
  });

  it('cachea horario y duración del delta sin borrar detalles ante deltas antiguos', async () => {
    const horario: Horario = {
      lun: [['09:00', '17:00']],
      mar: [],
      mie: [],
      jue: [],
      vie: [],
      sab: [],
      dom: [],
    };
    const registro: Record<string, unknown> & { _raw: Record<string, unknown> } = {
      _raw: {},
    };
    const coleccion = {
      query: jest.fn(() => ({
        fetch: jest.fn(async () => []),
      })),
      prepareCreate: jest.fn((preparar: (poi: never) => void) => {
        preparar(registro as never);
        return {};
      }),
    };
    jest.spyOn(database, 'get').mockReturnValue(coleccion as never);

    await new PoiLocalRepo().aplicarDeltas([
      { ...crearDelta(), horario, duracionVisitaMin: 75 },
    ]);

    expect(registro.horarioJson).toEqual(horario);
    expect(registro.duracionVisitaMin).toBe(75);

    const existente = {
      ...registro,
      update: jest.fn(async (actualizar: (poi: never) => void) => {
        actualizar(registro as never);
      }),
    };
    const coleccionConExistente = {
      find: jest.fn(async () => existente),
    };
    jest.spyOn(database, 'get').mockReturnValue(coleccionConExistente as never);

    await new PoiLocalRepo().upsertDelta(crearDelta());

    expect(registro.horarioJson).toEqual(horario);
    expect(registro.duracionVisitaMin).toBe(75);
  });
});
