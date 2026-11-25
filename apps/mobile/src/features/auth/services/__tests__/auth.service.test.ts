import type { RespuestaAuth } from '@trekko/contracts';

const mockEliminarTodos = jest.fn();
const mockLimpiar = jest.fn();

jest.mock('@/core/api', () => ({
  clienteApi: { post: jest.fn() },
}));

jest.mock('@/core/auth/sesion.store', () => ({
  guardarSesion: jest.fn(),
  cerrarSesion: jest.fn(),
  obtenerRefreshToken: jest.fn(),
}));

jest.mock('@/core/db/repositorios', () => ({
  ItinerarioLocalRepo: jest.fn().mockImplementation(() => ({
    eliminarTodos: mockEliminarTodos,
  })),
  ColaSyncRepo: jest.fn().mockImplementation(() => ({
    limpiar: mockLimpiar,
  })),
}));

import { clienteApi } from '@/core/api';
import {
  cerrarSesion as cerrarSesionLocal,
  guardarSesion,
  obtenerRefreshToken,
} from '@/core/auth/sesion.store';

import { AuthService, purgarDatosUsuarioLocal, RUTAS_AUTH_API } from '../auth.service';

const post = clienteApi.post as jest.Mock;
const guardar = guardarSesion as jest.Mock;
const limpiarSesion = cerrarSesionLocal as jest.Mock;
const refreshGuardado = obtenerRefreshToken as jest.Mock;

function respuestaAuth(): RespuestaAuth {
  return {
    usuario: {
      id: 'u-1',
      nombre: 'Ana Pérez',
      correo: 'ana@trekko.mx',
      roles: ['explorador' as RespuestaAuth['usuario']['modoActivo']],
      modoActivo: 'explorador' as RespuestaAuth['usuario']['modoActivo'],
      perfilVerificado: false,
    },
    tokens: {
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      accessExpiraEn: '2026-11-24T12:15:00.000Z',
    },
  };
}

function servicioConDependencias(): AuthService {
  return new AuthService({
    cliente: { post },
    guardarSesion: guardar,
    cerrarSesionLocal: limpiarSesion,
    obtenerRefreshToken: refreshGuardado,
    purgarDatosUsuario: purgarDatosUsuarioLocal,
  });
}

beforeEach(() => {
  post.mockResolvedValue(respuestaAuth());
  refreshGuardado.mockResolvedValue('refresh-1');
});

describe('AuthService (FRONT-03 tarea 2)', () => {
  it('registra, normaliza el correo y guarda la sesión (E-01)', async () => {
    const auth = await servicioConDependencias().registrar({
      nombre: '  Ana Pérez ',
      correo: ' ana@trekko.mx ',
      password: 'secreto123',
      aceptaAviso: true,
    });

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(RUTAS_AUTH_API.registro, {
      nombre: 'Ana Pérez',
      correo: 'ana@trekko.mx',
      password: 'secreto123',
      aceptaAviso: true,
    });
    expect(guardar).toHaveBeenCalledWith(auth);
  });

  it('inicia sesión y persiste los tokens (E-02)', async () => {
    const auth = await servicioConDependencias().iniciarSesion({
      correo: 'ana@trekko.mx',
      password: 'secreto123',
    });

    expect(post).toHaveBeenCalledWith(RUTAS_AUTH_API.login, {
      correo: 'ana@trekko.mx',
      password: 'secreto123',
    });
    expect(guardar).toHaveBeenCalledWith(auth);
  });

  it('cierra sesión: revoca el refresh, borra tokens y purga datos del usuario (E-04)', async () => {
    await servicioConDependencias().cerrarSesion();

    expect(post).toHaveBeenCalledWith(RUTAS_AUTH_API.logout, { refreshToken: 'refresh-1' });
    expect(limpiarSesion).toHaveBeenCalledTimes(1);
    expect(mockEliminarTodos).toHaveBeenCalledTimes(1);
    expect(mockLimpiar).toHaveBeenCalledTimes(1);
  });

  it('cierra la sesión localmente aunque el servidor falle (best-effort)', async () => {
    post.mockRejectedValueOnce(new Error('sin red'));

    await expect(servicioConDependencias().cerrarSesion()).resolves.toBeUndefined();

    expect(limpiarSesion).toHaveBeenCalledTimes(1);
    expect(mockEliminarTodos).toHaveBeenCalledTimes(1);
    expect(mockLimpiar).toHaveBeenCalledTimes(1);
  });

  it('no llama a logout si no hay refresh token, pero limpia igual', async () => {
    refreshGuardado.mockResolvedValueOnce(null);

    await servicioConDependencias().cerrarSesion();

    expect(post).not.toHaveBeenCalled();
    expect(limpiarSesion).toHaveBeenCalledTimes(1);
    expect(mockEliminarTodos).toHaveBeenCalledTimes(1);
  });
});
