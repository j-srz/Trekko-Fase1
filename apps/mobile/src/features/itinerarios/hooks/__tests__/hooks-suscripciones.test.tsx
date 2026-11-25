import { renderHook, waitFor } from '@testing-library/react-native';

import type { ServicioItinerarios } from '../../services/itinerarios.service';
import type { ServicioRutas } from '../../services/rutas.service';
import type { ItinerarioVista } from '../../types';
import { useItinerarios } from '../useItinerarios';
import { useRutasDestacadas } from '../useRutas';

describe('limpieza de suscripciones locales (FRONT-07)', () => {
  it('cancela la suscripción de itinerarios al desmontar', async () => {
    const cancelar = jest.fn();
    const servicio = {
      observarItinerarios: (oyente: (lista: ItinerarioVista[]) => void) => {
        oyente([]);
        return cancelar;
      },
    } as unknown as ServicioItinerarios;

    const { result, unmount } = await renderHook(() =>
      useItinerarios({ servicio, conectado: false }),
    );
    await waitFor(() => expect(result.current.cargando).toBe(false));
    await unmount();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });

  it('cancela la suscripción de rutas destacadas al desmontar', async () => {
    const cancelar = jest.fn();
    const servicio = {
      observarRutas: (oyente: (lista: unknown[]) => void) => {
        oyente([]);
        return cancelar;
      },
    } as unknown as ServicioRutas;

    const { result, unmount } = await renderHook(() =>
      useRutasDestacadas({ servicio }),
    );
    await waitFor(() => expect(result.current.cargando).toBe(false));
    await unmount();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });
});
