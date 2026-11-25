import { act, renderHook } from '@testing-library/react-native';

import { ErrorApi } from '@/core/api/error-api';

import {
  FakeServicioCatalogo,
  crearPoiVista,
} from '../../../../../test/helpers/fakes-catalogo';
import { usePoi } from '../usePoi';

const RESUMEN = crearPoiVista({
  id: 'cafe',
  nombre: 'Café Central',
  descripcion: null,
  horario: null,
});

const DETALLE = crearPoiVista({
  id: 'cafe',
  nombre: 'Café Central',
  descripcion: 'Café de especialidad',
  horario: { lun: [['09:00', '18:00']], mar: [], mie: [], jue: [], vie: [], sab: [], dom: [] },
  duracionVisitaMin: 45,
});

async function esperar(): Promise<void> {
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 10));
  });
}

describe('usePoi (FRONT-04 tarea 4)', () => {
  it('lee primero de local y no pide red si el refresco está desactivado', async () => {
    const servicio = new FakeServicioCatalogo([RESUMEN]);
    const { result } = await renderHook(() =>
      usePoi('cafe', { servicio, refrescar: false }),
    );
    await esperar();

    expect(result.current.poi?.nombre).toBe('Café Central');
    expect(result.current.cargando).toBe(false);
    expect(servicio.actualizarPoi).not.toHaveBeenCalled();
  });

  it('refresca el detalle con red y lo devuelve cacheado', async () => {
    const servicio = new FakeServicioCatalogo([RESUMEN]);
    servicio.detalle = DETALLE;
    const { result } = await renderHook(() => usePoi('cafe', { servicio }));
    await esperar();

    expect(servicio.actualizarPoi).toHaveBeenCalledWith('cafe');
    expect(result.current.poi?.descripcion).toBe('Café de especialidad');
    expect(result.current.poi?.duracionVisitaMin).toBe(45);
    expect(result.current.sinRed).toBe(false);
  });

  it('sin red conserva la copia local y lo informa', async () => {
    const servicio = new FakeServicioCatalogo([RESUMEN]);
    servicio.errorActualizar = new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null);
    const { result } = await renderHook(() => usePoi('cafe', { servicio }));
    await esperar();

    expect(result.current.poi?.nombre).toBe('Café Central');
    expect(result.current.sinRed).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('informa cuando el POI ya no está disponible en el servidor', async () => {
    const servicio = new FakeServicioCatalogo([RESUMEN]);
    servicio.errorActualizar = new ErrorApi(404, 'NO_ENCONTRADO', 'No existe.', null);
    const { result } = await renderHook(() => usePoi('cafe', { servicio }));
    await esperar();

    expect(result.current.poi?.nombre).toBe('Café Central');
    expect(result.current.error).toBe('Vuelve al inicio y elige otro lugar del directorio.');
  });

  it('sin copia local y sin red no inventa datos', async () => {
    const servicio = new FakeServicioCatalogo([]);
    servicio.errorActualizar = new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null);
    const { result } = await renderHook(() => usePoi('desconocido', { servicio }));
    await esperar();

    expect(result.current.poi).toBeNull();
    expect(result.current.sinRed).toBe(true);
    expect(result.current.cargando).toBe(false);
  });
});
