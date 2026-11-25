import { act, renderHook } from '@testing-library/react-native';

import { ErrorApi } from '@/core/api/error-api';

import {
  FakeServicioCatalogo,
  crearPoiVista,
} from '../../../../../test/helpers/fakes-catalogo';
import { FILTROS_INICIALES, type FiltrosPoi } from '../../types';
import { usePois } from '../usePois';

const CAFE = crearPoiVista({
  id: 'cafe',
  nombre: 'Café Central',
  categoria: { id: 1, slug: 'comida', nombre: 'Comida' },
});

const MUSEO = crearPoiVista({
  id: 'museo',
  nombre: 'Museo de Arte',
  categoria: { id: 2, slug: 'cultura', nombre: 'Cultura' },
});

/** Deja correr el tick de suscripción y el de sync. */
async function esperarTicks(): Promise<void> {
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 20));
  });
}

async function montar(
  servicio: FakeServicioCatalogo,
  filtros: FiltrosPoi = FILTROS_INICIALES,
  conectado: boolean | null = false,
) {
  const { result } = await renderHook(() => usePois(filtros, { servicio, conectado }));
  await esperarTicks();
  return result;
}

describe('usePois (FRONT-04 tarea 1)', () => {
  it('muestra la lista local de inmediato y no sincroniza sin red', async () => {
    const servicio = new FakeServicioCatalogo([CAFE, MUSEO]);
    const result = await montar(servicio);

    expect(result.current.cargando).toBe(false);
    expect(result.current.pois.map((poi) => poi.id)).toEqual(['cafe', 'museo']);
    expect(servicio.sincronizar).not.toHaveBeenCalled();
    expect(result.current.ultimaSincronizacion).toBe('2026-11-24T18:05:00.000Z');
  });

  it('dispara un sync en segundo plano cuando hay conexión', async () => {
    const servicio = new FakeServicioCatalogo([CAFE]);
    const result = await montar(servicio, FILTROS_INICIALES, true);

    expect(servicio.sincronizar).toHaveBeenCalledTimes(1);
    expect(result.current.ultimaSincronizacion).toBe('2026-11-24T19:00:00.000Z');
  });

  it('aplica los filtros sobre los datos locales', async () => {
    const servicio = new FakeServicioCatalogo([CAFE, MUSEO]);
    const result = await montar(servicio, {
      ...FILTROS_INICIALES,
      categorias: ['cultura'],
    });

    expect(result.current.pois.map((poi) => poi.id)).toEqual(['museo']);
    expect(result.current.todos).toHaveLength(2);
  });

  it('cancela la suscripción local al desmontar (sin fugas)', async () => {
    const servicio = new FakeServicioCatalogo([CAFE]);
    const cancelar = jest.fn();
    const original = servicio.observarPois.bind(servicio);
    servicio.observarPois = (oyente) => {
      const cancelarOriginal = original(oyente);
      return () => {
        cancelarOriginal();
        cancelar();
      };
    };

    const { unmount } = await renderHook(() =>
      usePois(FILTROS_INICIALES, { servicio, conectado: false }),
    );
    await esperarTicks();
    await unmount();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });

  it('no muestra error si el sync falla por falta de red', async () => {
    const servicio = new FakeServicioCatalogo([CAFE]);
    servicio.errorSincronizar = new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null);
    const result = await montar(servicio, FILTROS_INICIALES, true);

    expect(result.current.error).toBeNull();
    expect(result.current.pois.map((poi) => poi.id)).toEqual(['cafe']);
  });
});
