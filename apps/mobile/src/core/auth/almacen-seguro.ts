/**
 * Acceso a Expo SecureStore (FRONT-02 tarea 2).
 *
 * Los tokens y el resumen de sesión se guardan EXCLUSIVAMENTE aquí; nunca en
 * AsyncStorage (regla 01 §1). Este módulo es un adaptador mínimo para poder
 * mockear SecureStore en las pruebas de Jest.
 */
import * as SecureStore from 'expo-secure-store';

/** Claves de SecureStore. */
export const CLAVES_SEGURAS = {
  accessToken: 'trekko.accessToken',
  refreshToken: 'trekko.refreshToken',
  sesion: 'trekko.sesion',
} as const;

export async function guardarSeguro(clave: string, valor: string): Promise<void> {
  await SecureStore.setItemAsync(clave, valor);
}

export async function leerSeguro(clave: string): Promise<string | null> {
  return SecureStore.getItemAsync(clave);
}

export async function borrarSeguro(clave: string): Promise<void> {
  await SecureStore.deleteItemAsync(clave);
}
