export interface UsuarioAdmin {
  id: string;
  nombre: string;
  correo: string;
  roles: string[];
  estado: 'activa' | 'suspendida' | 'bloqueada';
  fechaRegistro: string;
}

export interface PoiAdmin {
  id: string;
  nombre: string;
  categoria: { id: number; slug: string; nombre: string };
  municipioId: number;
  destinoId: number;
  ubicacion: { lat: number; lng: number };
  costoPromedio: number;
  activo: boolean;
  esEjemplo: boolean;
}

export interface ItinerarioAdmin {
  id: string;
  titulo: string | null;
  propietario: { id: string; nombre: string; correo: string };
  fechaViaje: string;
  municipio: { id: number; nombre: string };
  costoTotalMxn: number;
  duracionTotalMin: number;
  dias: number;
  creadoEn: string;
}

export interface Pagina<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface UsuarioSesion {
  id: string;
  nombre: string;
  correo: string;
  roles: string[];
  modoActivo: string;
  perfilVerificado: boolean;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  accessExpiraEn: string;
}

export interface RespuestaAuth {
  usuario: UsuarioSesion;
  tokens: Tokens;
}

export class ErrorApi extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ErrorApi';
  }
}

function urlApi(path: string): string {
  const apiBase = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
  if (!apiBase) {
    throw new Error('Configura VITE_API_URL para conectar con la API de Trekko.');
  }
  return `${apiBase}${path}`;
}

async function leerRespuesta<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) return undefined as T;

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    throw new ErrorApi('La API devolvió una respuesta no válida.', respuesta.status);
  }

  if (!respuesta.ok) {
    const error = cuerpo as { codigo?: string; mensaje?: string };
    throw new ErrorApi(
      error.mensaje ?? 'No se pudo completar la solicitud.',
      respuesta.status,
      error.codigo,
    );
  }

  return cuerpo as T;
}

async function publicar<T>(path: string, datos: unknown): Promise<T> {
  const respuesta = await fetch(urlApi(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
  return leerRespuesta<T>(respuesta);
}

export async function iniciarSesion(
  correo: string,
  password: string,
): Promise<RespuestaAuth> {
  const respuesta = await publicar<RespuestaAuth>('/auth/login', { correo, password });
  if (!respuesta.usuario.roles.includes('admin')) {
    throw new ErrorApi('Esta cuenta no tiene acceso al panel administrativo.', 403, 'SIN_PERMISO');
  }
  return respuesta;
}

export function crearClienteAdmin(
  sesionInicial: RespuestaAuth,
  alRotarTokens: (sesion: RespuestaAuth) => void,
  alPerderAcceso: () => void,
) {
  let sesion = sesionInicial;
  let refreshEnCurso: Promise<RespuestaAuth> | null = null;

  async function refrescar(): Promise<RespuestaAuth> {
    if (!refreshEnCurso) {
      refreshEnCurso = publicar<RespuestaAuth>('/auth/refresh', {
        refreshToken: sesion.tokens.refreshToken,
      })
        .then((nuevaSesion) => {
          if (!nuevaSesion.usuario.roles.includes('admin')) {
            throw new ErrorApi('La cuenta ya no tiene acceso administrativo.', 403, 'SIN_PERMISO');
          }
          sesion = nuevaSesion;
          alRotarTokens(nuevaSesion);
          return nuevaSesion;
        })
        .catch((error: unknown) => {
          if (error instanceof ErrorApi && (error.status === 401 || error.status === 403)) {
            alPerderAcceso();
          }
          throw error;
        })
        .finally(() => {
          refreshEnCurso = null;
        });
    }
    return refreshEnCurso;
  }

  async function solicitar<T>(
    path: string,
    init: RequestInit = {},
    reintentar = true,
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${sesion.tokens.accessToken}`);
    const respuesta = await fetch(urlApi(path), { ...init, headers });

    if (respuesta.status === 401 && reintentar) {
      let error: ErrorApi;
      try {
        const cuerpo = (await respuesta.json()) as { codigo?: string; mensaje?: string };
        error = new ErrorApi(
          cuerpo.mensaje ?? 'La sesión ya no es válida.',
          respuesta.status,
          cuerpo.codigo,
        );
      } catch {
        throw new ErrorApi('La sesión ya no es válida.', respuesta.status);
      }

      if (error.code === 'TOKEN_EXPIRADO') {
        await refrescar();
        return solicitar<T>(path, init, false);
      }
      if (error.code === 'NO_AUTENTICADO') alPerderAcceso();
      throw error;
    }

    return leerRespuesta<T>(respuesta);
  }

  return {
    solicitar,
    async cerrarSesion(): Promise<void> {
      await refrescar();
      await solicitar<void>(
        '/auth/logout',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: sesion.tokens.refreshToken }),
        },
        false,
      );
    },
  };
}

/** Cliente autenticado que consumen las secciones del panel. */
export type ClienteAdmin = ReturnType<typeof crearClienteAdmin>;

export function parametros(
  valores: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor !== undefined && valor !== '') query.set(clave, String(valor));
  }
  return `?${query.toString()}`;
}
