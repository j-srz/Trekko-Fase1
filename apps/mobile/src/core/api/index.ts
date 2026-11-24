/**
 * Cliente API por defecto (FRONT-02 tarea 3), cableado a la sesión real.
 * Los services lo consumen vía `clienteApi`; las pruebas inyectan un `ClienteApi`
 * con un `fetcher` y una sesión falsos.
 */
import { ClienteApi, type SesionCliente } from './cliente';
import {
  aplicarTokens,
  cerrarSesion,
  obtenerAccessToken,
  obtenerRefreshToken,
} from '@/core/auth/sesion.store';

const adaptadorSesion: SesionCliente = {
  obtenerAccessToken,
  obtenerRefreshToken,
  aplicarTokens,
  cerrarSesion,
};

export const clienteApi = new ClienteApi({ sesion: adaptadorSesion });

export { ClienteApi } from './cliente';
export { CODIGO_ERROR_RED, ErrorApi, esErrorDeRed } from './error-api';
export type { MetodoHttp, SesionCliente } from './cliente';
