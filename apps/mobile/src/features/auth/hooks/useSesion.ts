/**
 * Sesión en la UI (FRONT-03 tarea 5).
 *
 * - `useSesion()` expone el estado de sesión y el cierre de sesión.
 * - `useArranqueSesion()` (solo en `app/_layout.tsx`) restaura la sesión sin
 *   red, aplica la guardia de rutas, arranca el motor de sync al entrar y lo
 *   vuelve a disparar al recuperar conexión (traspaso de F0202-10).
 */
import { useCallback, useEffect } from 'react';

import { router, useSegments } from 'expo-router';

import { restaurarSesion, useSesion as useSesionStore } from '@/core/auth/sesion.store';
import { alRecuperarSenial } from '@/core/conectividad/use-conectividad';
import { syncService } from '@/core/sync';

import { authService } from '../services/auth.service';
import { GRUPO_AUTH, RUTAS, type RutaAuth } from '../types';

export interface OpcionesUseSesion {
  /** Solo para pruebas: sustituye al `AuthService` real. */
  servicio?: { cerrarSesion: () => Promise<void> };
}

export function useSesion(opciones: OpcionesUseSesion = {}) {
  const servicio = opciones.servicio ?? authService;
  const hidratado = useSesionStore((estado) => estado.hidratado);
  const autenticado = useSesionStore((estado) => estado.autenticado);
  const usuario = useSesionStore((estado) => estado.usuario);
  const roles = useSesionStore((estado) => estado.roles);
  const modoActivo = useSesionStore((estado) => estado.modoActivo);

  const cerrarSesion = useCallback(async () => {
    try {
      await servicio.cerrarSesion();
    } catch {
      // La sesión local y los datos ya se limpiaron dentro del servicio; la
      // guardia manda a login en cuanto cambie el estado.
    }
  }, [servicio]);

  return { hidratado, autenticado, usuario, roles, modoActivo, cerrarSesion };
}

export interface OpcionesArranqueSesion {
  restaurar?: () => Promise<void>;
  sincronizar?: () => Promise<void>;
  navegar?: (ruta: RutaAuth) => void;
  alRecuperar?: (alVolver: () => void) => () => void;
  /** Solo para pruebas: sustituye a `useSegments()`. */
  segmentos?: readonly string[];
}

const navegarPorDefecto = (ruta: RutaAuth): void => {
  router.replace(ruta);
};

const sincronizarPorDefecto = (): Promise<void> => syncService.sincronizar();

/** Restauración + guardia de rutas + disparadores de sync del layout raíz. */
export function useArranqueSesion(opciones: OpcionesArranqueSesion = {}): void {
  const {
    restaurar = restaurarSesion,
    sincronizar = sincronizarPorDefecto,
    navegar = navegarPorDefecto,
    alRecuperar = alRecuperarSenial,
  } = opciones;

  const hidratado = useSesionStore((estado) => estado.hidratado);
  const autenticado = useSesionStore((estado) => estado.autenticado);
  const segmentosHook = useSegments();
  const segmentos = opciones.segmentos ?? segmentosHook;
  const primerSegmento = segmentos[0];

  // Restauración local (sin red) al montar el layout raíz.
  useEffect(() => {
    void restaurar().catch(() => {
      // Si SecureStore falla, el store queda sin sesión y la guardia manda a login.
    });
  }, [restaurar]);

  // Guardia: sin sesión → login; con sesión → inicio.
  useEffect(() => {
    if (!hidratado) {
      return;
    }
    const enAuth = primerSegmento === GRUPO_AUTH;
    if (!autenticado && !enAuth) {
      navegar(RUTAS.login);
      return;
    }
    if (autenticado && enAuth) {
      navegar(RUTAS.inicio);
    }
  }, [autenticado, hidratado, navegar, primerSegmento]);

  // Sync al arrancar con sesión.
  useEffect(() => {
    if (!autenticado) {
      return;
    }
    void sincronizar().catch(() => {
      // El motor ya maneja backoff y reintentos; la UI no se bloquea.
    });
  }, [autenticado, sincronizar]);

  // Sync al recuperar señal.
  useEffect(() => {
    if (!autenticado) {
      return;
    }
    return alRecuperar(() => {
      void sincronizar().catch(() => {
        // Idem: se reintenta en el siguiente disparo.
      });
    });
  }, [alRecuperar, autenticado, sincronizar]);
}
