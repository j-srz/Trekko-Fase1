/**
 * Cliente HTTP del API (FRONT-02 tarea 3).
 *
 * - Adjunta `Authorization: Bearer <accessToken>`.
 * - Ante `401 TOKEN_EXPIRADO` hace un único refresh concurrente (mutex) y
 *   reintenta la petición original una vez; si el refresh falla, cierra sesión.
 * - Mapea errores a `ErrorApi`. Timeout de 15 s. Sin reintentos automáticos
 *   (salvo el refresh transparente, que es seguro porque la petición fue 401).
 */
import type {
  DetalleError,
  RespuestaError,
  TokensAcceso,
  UsuarioResumen,
} from '@trekko/contracts';

import { obtenerUrlBaseApi } from '@/core/config/env';
import { CODIGO_ERROR_RED, ErrorApi } from './error-api';

export interface SesionCliente {
  obtenerAccessToken(): Promise<string | null>;
  obtenerRefreshToken(): Promise<string | null>;
  aplicarTokens(tokens: TokensAcceso, usuario?: UsuarioResumen): Promise<void>;
  cerrarSesion(): Promise<void>;
}

/** Respuesta mínima que el cliente necesita (la satisface `fetch` y los fakes). */
export interface RespuestaHttp {
  status: number;
  ok: boolean;
  text(): Promise<string>;
}

/** Firma de fetch reducida a lo que el cliente usa, para poder inyectar fakes. */
export type Fetcher = (
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
) => Promise<RespuestaHttp>;

export type MetodoHttp = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface OpcionesPeticion {
  metodo: MetodoHttp;
  ruta: string;
  cuerpo?: unknown;
}

const TIEMPO_ESPERA_MS = 15_000;

export class ClienteApi {
  private readonly baseUrl: string;
  private readonly sesion: SesionCliente;
  private readonly fetcher: Fetcher;
  private promesaRefresh: Promise<boolean> | null = null;

  constructor(opciones: { baseUrl?: string; sesion: SesionCliente; fetcher?: Fetcher }) {
    this.baseUrl = opciones.baseUrl ?? obtenerUrlBaseApi();
    this.sesion = opciones.sesion;
    this.fetcher = opciones.fetcher ?? ((url, init) => fetch(url, init));
  }

  get<T>(ruta: string): Promise<T> {
    return this.peticion<T>({ metodo: 'GET', ruta });
  }

  post<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.peticion<T>({ metodo: 'POST', ruta, cuerpo });
  }

  patch<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    return this.peticion<T>({ metodo: 'PATCH', ruta, cuerpo });
  }

  delete<T>(ruta: string): Promise<T> {
    return this.peticion<T>({ metodo: 'DELETE', ruta });
  }

  peticion<T>(opciones: OpcionesPeticion): Promise<T> {
    return this.peticionConRefresh<T>(opciones, false);
  }

  private async peticionConRefresh<T>(
    opciones: OpcionesPeticion,
    yaReintentada: boolean,
  ): Promise<T> {
    const accessToken = await this.sesion.obtenerAccessToken();
    const cabeceras: Record<string, string> = {};
    if (accessToken) {
      cabeceras.Authorization = `Bearer ${accessToken}`;
    }
    if (opciones.cuerpo !== undefined) {
      cabeceras['Content-Type'] = 'application/json';
    }

    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), TIEMPO_ESPERA_MS);

    let respuesta: RespuestaHttp;
    try {
      respuesta = await this.fetcher(this.url(opciones.ruta), {
        method: opciones.metodo,
        headers: cabeceras,
        body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
        signal: controlador.signal,
      });
    } catch (error) {
      throw this.errorDeRed(error);
    } finally {
      clearTimeout(temporizador);
    }

    const cuerpo = await this.leerJson(respuesta);

    if (respuesta.status === 401 && !yaReintentada && this.esTokenExpirado(cuerpo)) {
      const refrescado = await this.refrescarConMutex();
      if (refrescado) {
        return this.peticionConRefresh<T>(opciones, true);
      }
      await this.sesion.cerrarSesion();
      throw new ErrorApi(401, 'NO_AUTENTICADO', 'La sesión expiró.', null);
    }

    return this.procesarRespuesta<T>(respuesta, cuerpo);
  }

  private refrescarConMutex(): Promise<boolean> {
    if (!this.promesaRefresh) {
      this.promesaRefresh = this.hacerRefresh().finally(() => {
        this.promesaRefresh = null;
      });
    }
    return this.promesaRefresh;
  }

  private async hacerRefresh(): Promise<boolean> {
    const refreshToken = await this.sesion.obtenerRefreshToken();
    if (!refreshToken) {
      return false;
    }

    let respuesta: RespuestaHttp;
    try {
      respuesta = await this.fetcher(this.url('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      return false;
    }

    if (!respuesta.ok) {
      return false;
    }

    const datos = (await this.leerJson(respuesta)) as
      | { tokens?: TokensAcceso; usuario?: UsuarioResumen }
      | null;

    if (!datos?.tokens?.accessToken) {
      return false;
    }

    await this.sesion.aplicarTokens(datos.tokens, datos.usuario);
    return true;
  }

  private esTokenExpirado(cuerpo: unknown): boolean {
    const error = cuerpo as Partial<RespuestaError> | null;
    return error?.codigo === 'TOKEN_EXPIRADO';
  }

  private procesarRespuesta<T>(respuesta: RespuestaHttp, cuerpo: unknown): T {
    if (respuesta.ok) {
      return (cuerpo ?? undefined) as T;
    }

    const error = cuerpo as Partial<RespuestaError> | null;
    throw new ErrorApi(
      error?.statusCode ?? respuesta.status,
      error?.codigo ?? 'ERROR_INTERNO',
      error?.mensaje ?? 'Error inesperado del servidor.',
      error?.requestId ?? null,
      error?.detalles as DetalleError[] | undefined,
    );
  }

  private async leerJson(respuesta: RespuestaHttp): Promise<unknown> {
    const texto = await respuesta.text();
    if (!texto) {
      return null;
    }
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }

  private errorDeRed(error: unknown): ErrorApi {
    if (error instanceof Error && error.name === 'AbortError') {
      return new ErrorApi(0, CODIGO_ERROR_RED, 'La petición superó el tiempo de espera.', null);
    }
    return new ErrorApi(0, CODIGO_ERROR_RED, 'Sin conexión con el servidor.', null);
  }

  private url(ruta: string): string {
    return `${this.baseUrl}${ruta.startsWith('/') ? ruta : `/${ruta}`}`;
  }
}
