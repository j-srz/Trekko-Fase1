import type { CheckIn } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import { describirErrorFicha } from '../errores-fichas';
import {
  ExperienciaService,
  RUTAS_API_EXPERIENCIA,
  type PuertoClienteExperiencia,
} from '../experiencia.service';

const FICHA_ID = '11111111-1111-4111-8111-111111111111';
const CHECK_IN_ID = '99999999-9999-4999-8999-999999999999';

function clienteFalso(
  sobre: Partial<PuertoClienteExperiencia> = {},
): PuertoClienteExperiencia {
  return {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
    ...sobre,
  };
}

function servicio(cliente: PuertoClienteExperiencia, opId = 'op-generado') {
  return new ExperienciaService({
    cliente,
    generarOpId: () => opId,
  });
}

const CHECK_IN: CheckIn = {
  id: CHECK_IN_ID,
  usuarioId: 'usuario-1',
  fichaId: FICHA_ID,
  metodo: 'manual',
  ubicacion: null,
  precisionM: null,
  distanciaM: null,
  duracionMin: null,
  opId: 'op-1',
  fecha: '2026-12-01T10:00:00.000Z',
  sincronizado: true,
};

describe('ExperienciaService — favoritos', () => {
  it('consulta y alterna el favorito con POST/DELETE', async () => {
    const get = jest.fn().mockResolvedValue({ esFavorito: true });
    const post = jest.fn().mockResolvedValue({ fichaId: FICHA_ID, favorito: true });
    const borrar = jest.fn().mockResolvedValue({ fichaId: FICHA_ID, favorito: false });
    const svc = servicio(clienteFalso({ get, post, delete: borrar }));

    await expect(svc.consultarFavorito(FICHA_ID)).resolves.toEqual({ esFavorito: true });
    await expect(svc.marcarFavorito(FICHA_ID, true)).resolves.toEqual({
      fichaId: FICHA_ID,
      favorito: true,
    });
    await expect(svc.marcarFavorito(FICHA_ID, false)).resolves.toEqual({
      fichaId: FICHA_ID,
      favorito: false,
    });

    expect(get).toHaveBeenCalledWith(`/fichas/${FICHA_ID}/favorito`);
    expect(post).toHaveBeenCalledWith(`/fichas/${FICHA_ID}/favorito`);
    expect(borrar).toHaveBeenCalledWith(`/fichas/${FICHA_ID}/favorito`);
  });
});

describe('ExperienciaService — check-in idempotente', () => {
  it('reutiliza el opId recibido al reintentar (mismo cuerpo, sin duplicar)', async () => {
    const post = jest.fn().mockResolvedValue(CHECK_IN);
    const svc = servicio(clienteFalso({ post }), 'no-se-usa');

    await svc.crearCheckIn(FICHA_ID, 'op-estable');
    await svc.crearCheckIn(FICHA_ID, 'op-estable');

    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(1, RUTAS_API_EXPERIENCIA.checkIns, {
      opId: 'op-estable',
      fichaId: FICHA_ID,
      metodo: 'manual',
    });
    expect(post.mock.calls[1]?.[1]).toEqual(post.mock.calls[0]?.[1]);
  });

  it('genera un opId nuevo cuando no se recibe y lo incluye en el cuerpo', async () => {
    const post = jest.fn().mockResolvedValue(CHECK_IN);
    const svc = servicio(clienteFalso({ post }), 'op-uuid');

    await svc.crearCheckIn(FICHA_ID, undefined, 95);

    expect(post).toHaveBeenCalledWith(RUTAS_API_EXPERIENCIA.checkIns, {
      opId: 'op-uuid',
      fichaId: FICHA_ID,
      metodo: 'manual',
      duracionMin: 95,
    });
  });
});

describe('ExperienciaService — reseñas y aportes', () => {
  it('envía la reseña verificada con su check-in y criterios', async () => {
    const post = jest.fn().mockResolvedValue({ id: 'resena-1' });
    const svc = servicio(clienteFalso({ post }));

    await svc.crearResena(FICHA_ID, CHECK_IN_ID, 4, '  Buen tour  ', [
      { criterioSlug: 'precio', valor: 4 },
    ]);

    expect(post).toHaveBeenCalledWith(RUTAS_API_EXPERIENCIA.resenas, {
      fichaId: FICHA_ID,
      checkInId: CHECK_IN_ID,
      calificacion: 4,
      origen: 'verificada',
      texto: 'Buen tour',
      criterios: [{ criterioSlug: 'precio', valor: 4 }],
    });
  });

  it('envía el aporte de duración pendiente de moderación', async () => {
    const post = jest.fn().mockResolvedValue({ id: 'aporte-1' });
    const svc = servicio(clienteFalso({ post }));

    await svc.crearAporte(FICHA_ID, 'duracion', 'Duró menos', 75);

    expect(post).toHaveBeenCalledWith(RUTAS_API_EXPERIENCIA.aportes, {
      fichaId: FICHA_ID,
      tipo: 'duracion',
      texto: 'Duró menos',
      duracionMin: 75,
    });
  });
});

describe('ExperienciaService — errores', () => {
  it('traduce 400 con detalles, 403 sin permiso y red', () => {
    const invalido = new ErrorApi(400, 'DATOS_INVALIDOS', 'Revisa', null, [
      { campo: 'calificacion', mensaje: 'Fuera de rango' },
    ]);
    expect(describirErrorFicha(invalido).porCampo.calificacion).toBe('Fuera de rango');

    const prohibido = new ErrorApi(403, 'SIN_PERMISO', 'No', null);
    expect(describirErrorFicha(prohibido).mensaje).toContain('permiso');

    const red = new ErrorApi(0, 'ERROR_DE_RED', 'sin red', null);
    expect(describirErrorFicha(red).reintentable).toBe(true);
  });
});
