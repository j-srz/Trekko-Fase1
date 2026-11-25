import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useAnuncioAccesible } from '../use-anuncio';

describe('useAnuncioAccesible (FRONT-07)', () => {
  let anuncio: jest.SpyInstance;

  beforeEach(() => {
    anuncio = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    anuncio.mockRestore();
  });

  it('anuncia una sola vez el mismo mensaje y de nuevo si reaparece', async () => {
    const { rerender } = await renderHook(
      ({ mensaje }: { mensaje: string | null }) => useAnuncioAccesible(mensaje),
      { initialProps: { mensaje: null as string | null } },
    );

    await rerender({ mensaje: 'Error de red' });
    await rerender({ mensaje: 'Error de red' });
    expect(anuncio).toHaveBeenCalledTimes(1);

    await rerender({ mensaje: null });
    await rerender({ mensaje: 'Error de red' });
    expect(anuncio).toHaveBeenCalledTimes(2);
  });
});
