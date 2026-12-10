/**
 * Configuración de entorno del cliente (FRONT-02 tarea 1).
 *
 * La URL base del API sale de `EXPO_PUBLIC_API_URL`, que Expo inyecta en tiempo
 * de build. HTTPS es obligatorio fuera de `__DEV__` (01 §8: HTTPS siempre).
 */

/** URL de respaldo para desarrollo local (Metro + API en :3000). */
const URL_POR_DEFECTO_DEV = 'http://localhost:3000';

/** true solo en desarrollo (build de desarrollo o Expo Go). */
function esDesarrollo(): boolean {
  return typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';
}

/**
 * Devuelve la URL base del API, sin barra final.
 *
 * Reglas:
 * - en desarrollo sin `EXPO_PUBLIC_API_URL` se usa `http://localhost:3000`;
 * - en producción la variable es obligatoria y debe ser HTTPS;
 * - un build de prueba puede permitir HTTP con `EXPO_PUBLIC_PERMITIR_HTTP=true`.
 */
export function obtenerUrlBaseApi(): string {
  const bruta = process.env.EXPO_PUBLIC_API_URL;

  if (!bruta) {
    if (esDesarrollo()) {
      return URL_POR_DEFECTO_DEV;
    }
    throw new Error('Falta EXPO_PUBLIC_API_URL: define la URL del API antes de compilar.');
  }

  const url = bruta.trim().replace(/\/+$/, '');
  const permiteHttp =
    esDesarrollo() || process.env.EXPO_PUBLIC_PERMITIR_HTTP === 'true';

  if (!permiteHttp && !url.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_API_URL debe usar HTTPS en producción.');
  }

  return url;
}
