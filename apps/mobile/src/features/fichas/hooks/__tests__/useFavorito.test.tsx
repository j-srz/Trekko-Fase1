import { act, renderHook, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '@/core/api';

import type { ServicioExperiencia } from '../../services/experiencia.service';
import { useFavorito } from '../useFavorito';

function servicioFalso(sobre: Partial<ServicioExperiencia> = {}): ServicioExperiencia {
  return {
    nuevoOpId: jest.fn(() => 'op-fijo'),
    consultarFavorito: jest.fn(async () => ({ esFavorito: false })),
    marcarFavorito: jest.fn(async (_id: string, favorito: boolean) => ({
      fichaId: 'ficha-1',
      favorito,
    })),
    crearCheckIn: jest.fn(),
    crearResena: jest.fn(),
    crearAporte: jest.fn(),
    ...sobre,
  } as ServicioExperiencia;
}

describe('useFavorito', () => {
  it('hace toggle optimista y confirma el estado del servidor', async () => {
    const servicio = servicioFalso();
    const { result } = await renderHook(() =>
      useFavorito('ficha-1', { servicio }),
    );

    await waitFor(() => expect(result.current.disponible).toBe(true));
    expect(result.current.esFavorito).toBe(false);

    await act(async () => {
      await result.current.alternar();
    });

    expect(servicio.marcarFavorito).toHaveBeenCalledWith('ficha-1', true);
    expect(result.current.esFavorito).toBe(true);
  });

  it('revierte el cambio optimista si la API falla', async () => {
    const servicio = servicioFalso({
      marcarFavorito: jest.fn(async () => {
        throw new ErrorApi(0, 'ERROR_DE_RED', 'sin red', null);
      }),
    });
    const { result } = await renderHook(() =>
      useFavorito('ficha-1', { servicio }),
    );

    await waitFor(() => expect(result.current.disponible).toBe(true));

    await act(async () => {
      await result.current.alternar();
    });

    expect(result.current.esFavorito).toBe(false);
    expect(result.current.error).not.toBeNull();
  });

  it('sin sesión deja el botón no disponible sin error persistente', async () => {
    const servicio = servicioFalso({
      consultarFavorito: jest.fn(async () => {
        throw new ErrorApi(401, 'NO_AUTENTICADO', 'x', null);
      }),
    });
    const { result } = await renderHook(() =>
      useFavorito('ficha-1', { servicio }),
    );

    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.disponible).toBe(false);
    expect(result.current.error).toBeNull();
  });
});
