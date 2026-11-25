import { act, renderHook } from '@testing-library/react-native';

import type {
  EstadoPermisoUbicacion,
  ResultadoUbicacion,
  ServicioUbicacion,
} from '../../services/ubicacion.service';
import { useUbicacion } from '../useUbicacion';

const POSICION: ResultadoUbicacion = {
  estado: 'concedido',
  lat: 21.88,
  lng: -102.296,
};

class FakeUbicacion implements ServicioUbicacion {
  permiso: EstadoPermisoUbicacion = 'noDeterminado';
  resultado: ResultadoUbicacion = POSICION;
  permisoActual = jest.fn(async () => this.permiso);
  posicionActual = jest.fn(async () => this.resultado);
  solicitar = jest.fn(async () => this.resultado);
}

async function esperarTicks(): Promise<void> {
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 20));
  });
}

async function montar(servicio: FakeUbicacion) {
  const { result } = await renderHook(() => useUbicacion({ servicio }));
  await esperarTicks();
  return result;
}

describe('useUbicacion (FRONT-05 tarea 3)', () => {
  it('si el permiso ya estaba concedido obtiene la posición sin volver a preguntar', async () => {
    const servicio = new FakeUbicacion();
    servicio.permiso = 'concedido';

    const result = await montar(servicio);

    expect(result.current.estado).toBe('concedido');
    expect(result.current.posicion).toEqual({ lat: 21.88, lng: -102.296 });
    expect(servicio.permisoActual).toHaveBeenCalledTimes(1);
    expect(servicio.posicionActual).toHaveBeenCalledTimes(1);
    expect(servicio.solicitar).not.toHaveBeenCalled();
  });

  it('con permiso sin decidir no abre el diálogo hasta que el usuario lo pide', async () => {
    const servicio = new FakeUbicacion();
    servicio.permiso = 'noDeterminado';

    const result = await montar(servicio);

    expect(result.current.estado).toBe('inicial');
    expect(result.current.posicion).toBeNull();
    expect(servicio.solicitar).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.solicitar();
    });

    expect(servicio.solicitar).toHaveBeenCalledTimes(1);
    expect(result.current.estado).toBe('concedido');
    expect(result.current.posicion).toEqual({ lat: 21.88, lng: -102.296 });
  });

  it('si el permiso está denegado no pide posición y deja reintentar', async () => {
    const servicio = new FakeUbicacion();
    servicio.permiso = 'denegado';

    const result = await montar(servicio);

    expect(result.current.estado).toBe('denegado');
    expect(result.current.posicion).toBeNull();
    expect(servicio.posicionActual).not.toHaveBeenCalled();
  });

  it('propaga la negativa del diálogo del sistema', async () => {
    const servicio = new FakeUbicacion();
    servicio.resultado = { estado: 'denegado', puedeReintentar: false };

    const result = await montar(servicio);

    await act(async () => {
      await result.current.solicitar();
    });

    expect(result.current.estado).toBe('denegado');
    expect(result.current.puedeReintentar).toBe(false);
    expect(result.current.posicion).toBeNull();
  });

  it('marca error si el GPS falla o se agota el tiempo', async () => {
    const servicio = new FakeUbicacion();
    servicio.resultado = { estado: 'error' };

    const result = await montar(servicio);

    await act(async () => {
      await result.current.solicitar();
    });

    expect(result.current.estado).toBe('error');
    expect(result.current.posicion).toBeNull();
  });
});
