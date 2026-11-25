/**
 * Ubicación en primer plano (FRONT-05 tarea 3).
 *
 * Única puerta a `expo-location`. Solo se solicita permiso FOREGROUND
 * (`requestForegroundPermissionsAsync`); jamás se pide ubicación en segundo
 * plano ni se registra un `watchPositionAsync`.
 */
import * as Location from 'expo-location';
import { Linking } from 'react-native';

export type EstadoPermisoUbicacion = 'concedido' | 'denegado' | 'noDeterminado';

export type ResultadoUbicacion =
  | { estado: 'concedido'; lat: number; lng: number }
  | { estado: 'denegado'; puedeReintentar: boolean }
  | { estado: 'error' };

/** Puerto para inyectar un doble en las pruebas. */
export interface ServicioUbicacion {
  permisoActual(): Promise<EstadoPermisoUbicacion>;
  solicitar(): Promise<ResultadoUbicacion>;
  posicionActual(): Promise<ResultadoUbicacion>;
  /** Abre los ajustes del sistema cuando el permiso ya no se puede pedir. */
  abrirAjustes(): Promise<boolean>;
}

/** Límite para no dejar la UI en «Obteniendo tu ubicación…» para siempre. */
export const LIMITE_UBICACION_MS = 15_000;

function estadoDePermiso(respuesta: Location.LocationPermissionResponse): EstadoPermisoUbicacion {
  if (respuesta.granted) {
    return 'concedido';
  }
  return respuesta.canAskAgain ? 'noDeterminado' : 'denegado';
}

function conLimite<T>(promesa: Promise<T>, limiteMs: number): Promise<T | 'tiempo-agotado'> {
  return new Promise((resolver) => {
    const temporizador = setTimeout(() => resolver('tiempo-agotado'), limiteMs);
    promesa.then(
      (valor) => {
        clearTimeout(temporizador);
        resolver(valor);
      },
      () => {
        clearTimeout(temporizador);
        resolver('tiempo-agotado');
      },
    );
  });
}

export class UbicacionService implements ServicioUbicacion {
  async permisoActual(): Promise<EstadoPermisoUbicacion> {
    try {
      return estadoDePermiso(await Location.getForegroundPermissionsAsync());
    } catch {
      return 'noDeterminado';
    }
  }

  /**
   * Pide permiso (solo si hace falta) y devuelve una posición puntual. La
   * llamada la hace la UI únicamente cuando el usuario pulsa el botón.
   */
  async solicitar(): Promise<ResultadoUbicacion> {
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        return { estado: 'denegado', puedeReintentar: permiso.canAskAgain };
      }
      return await this.posicionActual();
    } catch {
      return { estado: 'error' };
    }
  }

  /**
   * Abre los ajustes del sistema (FRONT-07). Es la única salida cuando el
   * permiso quedó denegado de forma permanente (`canAskAgain === false`).
   */
  async abrirAjustes(): Promise<boolean> {
    try {
      await Linking.openSettings();
      return true;
    } catch {
      return false;
    }
  }

  /** Posición puntual; no inicia seguimiento ni envía nada por sí sola. */
  async posicionActual(): Promise<ResultadoUbicacion> {
    try {
      const habilitados = await Location.hasServicesEnabledAsync();
      if (!habilitados) {
        return { estado: 'error' };
      }

      const posicion = await conLimite(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        LIMITE_UBICACION_MS,
      );

      if (posicion === 'tiempo-agotado') {
        return { estado: 'error' };
      }

      return {
        estado: 'concedido',
        lat: posicion.coords.latitude,
        lng: posicion.coords.longitude,
      };
    } catch {
      return { estado: 'error' };
    }
  }
}

export const ubicacionService = new UbicacionService();
