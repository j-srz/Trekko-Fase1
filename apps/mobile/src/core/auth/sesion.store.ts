/**
 * Sesión del usuario (FRONT-02 tarea 2).
 *
 * - Los tokens viven SOLO en Expo SecureStore (persistencia) y en un caché en
 *   memoria para no leer SecureStore en cada petición.
 * - El estado visible (usuario, roles, modoActivo) vive en un store de Zustand.
 * - `restaurarSesion()` reconstruye la sesión sin red al arrancar.
 *
 * El cableado de `restaurarSesion()` al layout raíz corresponde a FRONT-03.
 */
import { create } from 'zustand';

import type { RespuestaAuth, Rol, TokensAcceso, UsuarioResumen } from '@trekko/contracts';

import { borrarSeguro, CLAVES_SEGURAS, guardarSeguro, leerSeguro } from './almacen-seguro';

export interface EstadoSesion {
  usuario: UsuarioResumen | null;
  roles: Rol[];
  modoActivo: Rol | null;
  autenticado: boolean;
  /** true cuando ya se restauró (o se confirmó vacía) la sesión al arrancar. */
  hidratado: boolean;
}

const estadoInicial: EstadoSesion = {
  usuario: null,
  roles: [],
  modoActivo: null,
  autenticado: false,
  hidratado: false,
};

interface AccionesSesion {
  establecerSesion: (auth: RespuestaAuth) => void;
  limpiar: () => void;
}

export const useSesion = create<EstadoSesion & AccionesSesion>((set) => ({
  ...estadoInicial,
  establecerSesion: (auth) =>
    set({
      usuario: auth.usuario,
      roles: auth.usuario.roles,
      modoActivo: auth.usuario.modoActivo,
      autenticado: true,
      hidratado: true,
    }),
  limpiar: () => set({ ...estadoInicial, hidratado: true }),
}));

/** Caché en memoria del access token para no leer SecureStore en cada request. */
let accessTokenEnMemoria: string | null = null;

/** Persiste tokens + resumen de sesión y actualiza el estado en memoria. */
export async function guardarSesion(auth: RespuestaAuth): Promise<void> {
  accessTokenEnMemoria = auth.tokens.accessToken;
  await guardarSeguro(CLAVES_SEGURAS.accessToken, auth.tokens.accessToken);
  await guardarSeguro(CLAVES_SEGURAS.refreshToken, auth.tokens.refreshToken);
  await guardarSeguro(CLAVES_SEGURAS.sesion, JSON.stringify(auth.usuario));
  useSesion.getState().establecerSesion(auth);
}

/** Restaura la sesión desde SecureStore sin red (se llama al arrancar). */
export async function restaurarSesion(): Promise<void> {
  const accessToken = await leerSeguro(CLAVES_SEGURAS.accessToken);
  const sesionCruda = await leerSeguro(CLAVES_SEGURAS.sesion);
  accessTokenEnMemoria = accessToken;

  if (accessToken && sesionCruda) {
    try {
      const usuario = JSON.parse(sesionCruda) as UsuarioResumen;
      useSesion.setState({
        usuario,
        roles: usuario.roles,
        modoActivo: usuario.modoActivo,
        autenticado: true,
        hidratado: true,
      });
      return;
    } catch {
      // Resumen corrupto: se limpia la sesión.
    }
  }

  useSesion.getState().limpiar();
}

/** Cierra la sesión de forma limpia (SecureStore + estado). */
export async function cerrarSesion(): Promise<void> {
  accessTokenEnMemoria = null;
  await borrarSeguro(CLAVES_SEGURAS.accessToken);
  await borrarSeguro(CLAVES_SEGURAS.refreshToken);
  await borrarSeguro(CLAVES_SEGURAS.sesion);
  useSesion.getState().limpiar();
}

export async function obtenerAccessToken(): Promise<string | null> {
  if (accessTokenEnMemoria) {
    return accessTokenEnMemoria;
  }
  accessTokenEnMemoria = await leerSeguro(CLAVES_SEGURAS.accessToken);
  return accessTokenEnMemoria;
}

export async function obtenerRefreshToken(): Promise<string | null> {
  return leerSeguro(CLAVES_SEGURAS.refreshToken);
}

/** Tras un PATCH /perfil exitoso: refresca el usuario visible y persistido. */
export async function actualizarUsuarioSesion(usuario: UsuarioResumen): Promise<void> {
  await guardarSeguro(CLAVES_SEGURAS.sesion, JSON.stringify(usuario));
  useSesion.setState({
    usuario,
    roles: usuario.roles,
    modoActivo: usuario.modoActivo,
  });
}

/** Tras un refresh exitoso: rota los tokens y actualiza el usuario si llega. */
export async function aplicarTokens(tokens: TokensAcceso, usuario?: UsuarioResumen): Promise<void> {
  accessTokenEnMemoria = tokens.accessToken;
  await guardarSeguro(CLAVES_SEGURAS.accessToken, tokens.accessToken);
  await guardarSeguro(CLAVES_SEGURAS.refreshToken, tokens.refreshToken);
  if (usuario) {
    await guardarSeguro(CLAVES_SEGURAS.sesion, JSON.stringify(usuario));
    useSesion.setState({
      usuario,
      roles: usuario.roles,
      modoActivo: usuario.modoActivo,
      autenticado: true,
    });
  }
}
