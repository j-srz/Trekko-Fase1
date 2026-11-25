import { act, renderHook, waitFor } from '@testing-library/react-native';

const mockReplace = jest.fn();
const mockSincronizar = jest.fn();
const mockCerrarSesionServicio = jest.fn();

jest.mock('expo-router', () => ({
  router: { replace: mockReplace },
  useSegments: jest.fn(() => []),
}));

jest.mock('@/core/sync', () => ({
  syncService: { sincronizar: mockSincronizar },
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  alRecuperarSenial: jest.fn(() => jest.fn()),
}));

import { useSesion as useSesionStore } from '@/core/auth/sesion.store';

import { GRUPO_AUTH, RUTAS } from '../../types';
import type { OpcionesArranqueSesion } from '../useSesion';
import { useArranqueSesion, useSesion } from '../useSesion';

function fijarSesion(autenticado: boolean, hidratado: boolean): void {
  useSesionStore.setState({
    usuario: null,
    roles: [],
    modoActivo: null,
    autenticado,
    hidratado,
  });
}

async function montarArranque(opciones: OpcionesArranqueSesion) {
  const utilidades = await renderHook(() => useArranqueSesion(opciones));
  // RNTL 14 ejecuta los efectos en un tick posterior al montaje.
  await act(async () => undefined);
  return utilidades;
}

beforeEach(() => {
  mockSincronizar.mockResolvedValue(undefined);
  mockCerrarSesionServicio.mockResolvedValue(undefined);
  fijarSesion(false, false);
});

describe('guardia de rutas y arranque de sesión (FRONT-03 tarea 5)', () => {
  it('restaura la sesión al montar el layout raíz', async () => {
    const restaurar = jest.fn().mockResolvedValue(undefined);
    fijarSesion(false, true);

    await montarArranque({
      restaurar,
      sincronizar: mockSincronizar,
      navegar: jest.fn(),
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: ['(tabs)'],
    });

    await waitFor(() => expect(restaurar).toHaveBeenCalledTimes(1));
  });

  it('sin sesión redirige a (auth)/login', async () => {
    const navegar = jest.fn();
    fijarSesion(false, true);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar,
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: ['(tabs)'],
    });

    await waitFor(() => expect(navegar).toHaveBeenCalledWith(RUTAS.login));
  });

  it('con sesión redirige a las pestañas (inicio)', async () => {
    const navegar = jest.fn();
    fijarSesion(true, true);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar,
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: [GRUPO_AUTH],
    });

    await waitFor(() => expect(navegar).toHaveBeenCalledWith(RUTAS.inicio));
  });

  it('con sesión y ya en (tabs) no navega', async () => {
    const navegar = jest.fn();
    fijarSesion(true, true);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar,
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: ['(tabs)'],
    });

    expect(navegar).not.toHaveBeenCalled();
  });

  it('no decide nada hasta hidratar (evita el destello de login)', async () => {
    const navegar = jest.fn();
    fijarSesion(false, false);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar,
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: ['(tabs)'],
    });

    expect(navegar).not.toHaveBeenCalled();
  });

  it('sincroniza al arrancar con sesión y al recuperar señal', async () => {
    let dispararRecuperacion: (() => void) | undefined;
    const alRecuperar = jest.fn((alVolver: () => void) => {
      dispararRecuperacion = alVolver;
      return jest.fn();
    });
    fijarSesion(true, true);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar: jest.fn(),
      alRecuperar,
      segmentos: ['(tabs)'],
    });

    await waitFor(() => expect(mockSincronizar).toHaveBeenCalledTimes(1));

    await act(async () => {
      dispararRecuperacion?.();
    });

    await waitFor(() => expect(mockSincronizar).toHaveBeenCalledTimes(2));
  });

  it('no sincroniza sin sesión', async () => {
    fijarSesion(false, true);

    await montarArranque({
      restaurar: jest.fn().mockResolvedValue(undefined),
      sincronizar: mockSincronizar,
      navegar: jest.fn(),
      alRecuperar: jest.fn(() => jest.fn()),
      segmentos: ['(auth)'],
    });

    expect(mockSincronizar).not.toHaveBeenCalled();
  });

  it('cerrar sesión delega en el servicio de auth', async () => {
    fijarSesion(true, true);
    const { result } = await renderHook(() =>
      useSesion({ servicio: { cerrarSesion: mockCerrarSesionServicio } }),
    );
    await act(async () => undefined);

    await act(async () => {
      await result.current.cerrarSesion();
    });

    expect(mockCerrarSesionServicio).toHaveBeenCalledTimes(1);
  });
});
