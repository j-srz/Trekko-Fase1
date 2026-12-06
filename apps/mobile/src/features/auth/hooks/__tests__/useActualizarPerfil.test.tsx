import { act, renderHook } from '@testing-library/react-native';

import type { UsuarioResumen } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import { useActualizarPerfil } from '../useActualizarPerfil';

describe('useActualizarPerfil (E-06)', () => {
  it('rechaza un nombre de menos de 2 caracteres', async () => {
    const actualizarPerfil = jest.fn();
    const { result } = await renderHook(() =>
      useActualizarPerfil({ nombreInicial: 'Ana', servicio: { actualizarPerfil } }),
    );

    await act(async () => {
      result.current.cambiarNombre(' A ');
    });
    let guardado = true;
    await act(async () => {
      guardado = await result.current.guardar();
    });

    expect(guardado).toBe(false);
    expect(result.current.errorNombre).toBe(t('auth.errores.nombreCorto'));
    expect(actualizarPerfil).not.toHaveBeenCalled();
  });

  it('envía el nombre normalizado y devuelve true', async () => {
    const actualizarPerfil = jest.fn(
      async (): Promise<UsuarioResumen> => ({} as UsuarioResumen),
    );
    const { result } = await renderHook(() =>
      useActualizarPerfil({ nombreInicial: 'Ana', servicio: { actualizarPerfil } }),
    );

    await act(async () => {
      result.current.cambiarNombre('  Ana Gómez ');
    });
    let guardado = false;
    await act(async () => {
      guardado = await result.current.guardar();
    });

    expect(guardado).toBe(true);
    expect(actualizarPerfil).toHaveBeenCalledWith('Ana Gómez');
    expect(result.current.nombre).toBe('Ana Gómez');
  });
});
