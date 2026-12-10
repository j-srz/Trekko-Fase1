import { act, renderHook } from '@testing-library/react-native';

import type { CheckIn } from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import type { ServicioExperiencia } from '../../services/experiencia.service';
import { useExperiencia } from '../useExperiencia';

const CHECK_IN: CheckIn = {
  id: 'checkin-1',
  usuarioId: 'usuario-1',
  fichaId: 'ficha-1',
  metodo: 'manual',
  ubicacion: null,
  precisionM: null,
  distanciaM: null,
  duracionMin: null,
  opId: 'op-fijo',
  fecha: '2026-12-01T10:00:00.000Z',
  sincronizado: true,
};

function servicioFalso(
  sobre: Partial<ServicioExperiencia> = {},
): ServicioExperiencia {
  return {
    nuevoOpId: jest.fn(() => 'op-fijo'),
    consultarFavorito: jest.fn(),
    marcarFavorito: jest.fn(),
    crearCheckIn: jest.fn(async (_fichaId: string, opId?: string) => ({
      ...CHECK_IN,
      opId: opId ?? 'op-fijo',
    })),
    crearResena: jest.fn(),
    crearAporte: jest.fn(),
    ...sobre,
  } as ServicioExperiencia;
}

describe('useExperiencia — idempotencia del check-in', () => {
  it('reutiliza el mismo opId tras un fallo de red y después del éxito', async () => {
    const crearCheckIn = jest
      .fn()
      .mockRejectedValueOnce(new ErrorApi(0, 'ERROR_DE_RED', 'sin red', null))
      .mockResolvedValue(CHECK_IN);
    const servicio = servicioFalso({
      crearCheckIn: crearCheckIn as unknown as ServicioExperiencia['crearCheckIn'],
    });
    const { result } = await renderHook(() =>
      useExperiencia('ficha-1', { servicio }),
    );

    await act(async () => {
      expect(await result.current.registrarVisita()).toBe(false);
    });
    await act(async () => {
      expect(await result.current.registrarVisita()).toBe(true);
    });
    await act(async () => {
      expect(await result.current.registrarVisita()).toBe(true);
    });

    expect(servicio.nuevoOpId).toHaveBeenCalledTimes(1);
    expect(crearCheckIn).toHaveBeenCalledTimes(3);
    for (const llamada of crearCheckIn.mock.calls) {
      expect(llamada[1]).toBe('op-fijo');
    }
  });

  it('genera un opId nuevo solo al reiniciar el flujo', async () => {
    const servicio = servicioFalso();
    const { result } = await renderHook(() =>
      useExperiencia('ficha-1', { servicio }),
    );

    await act(async () => {
      await result.current.registrarVisita();
    });
    await act(async () => {
      result.current.reiniciar();
    });
    await act(async () => {
      await result.current.registrarVisita();
    });

    expect(servicio.nuevoOpId).toHaveBeenCalledTimes(2);
  });
});
