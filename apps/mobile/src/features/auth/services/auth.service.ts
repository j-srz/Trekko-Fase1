/**
 * Servicio de autenticación (FRONT-03 tarea 2).
 *
 * Es el ÚNICO archivo del móvil que habla con los endpoints de auth (E-01,
 * E-02 y E-04). Guarda/borra la sesión con el store de FRONT-02 y, al cerrar
 * sesión, purga los datos del usuario en la base local (itinerarios y cola;
 * el catálogo se conserva).
 *
 * Las dependencias son inyectables para probarlo sin red ni SecureStore.
 */
import type {
  ActualizarPerfilPeticion,
  LoginPeticion,
  RegistroPeticion,
  RespuestaAuth,
  UsuarioResumen,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';
import {
  actualizarUsuarioSesion,
  cerrarSesion as cerrarSesionLocal,
  guardarSesion,
  obtenerRefreshToken,
} from '@/core/auth/sesion.store';
import {
  ColaSyncRepo,
  ContenidoLocalRepo,
  ItinerarioLocalRepo,
} from '@/core/db/repositorios';

/** Rutas del API de auth (CONTRATO_API_REST §2). */
export const RUTAS_AUTH_API = {
  registro: '/auth/register',
  login: '/auth/login',
  logout: '/auth/logout',
  perfil: '/perfil',
} as const;

/** Parte del cliente HTTP que usa este servicio. */
export interface ClienteAuth {
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
  patch<T>(ruta: string, cuerpo?: unknown): Promise<T>;
}

export interface DependenciasAuth {
  cliente: ClienteAuth;
  guardarSesion: (auth: RespuestaAuth) => Promise<void>;
  cerrarSesionLocal: () => Promise<void>;
  obtenerRefreshToken: () => Promise<string | null>;
  /** Refresca el usuario visible tras un cambio de perfil (E-06). */
  actualizarUsuario: (usuario: UsuarioResumen) => Promise<void>;
  /** Borra itinerarios/paradas y la cola de sync; el catálogo no se toca. */
  purgarDatosUsuario: () => Promise<void>;
}

/**
 * Purga los datos del usuario en WatermelonDB. Vive aquí (services) porque los
 * repositorios son la única puerta de entrada a la base local.
 */
export async function purgarDatosUsuarioLocal(): Promise<void> {
  await new ItinerarioLocalRepo().eliminarTodos();
  await new ColaSyncRepo().limpiar();
  // OLA-4-B2: las reseñas/aportes propios tampoco sobreviven al cierre.
  await new ContenidoLocalRepo().limpiar();
}

const dependenciasPorDefecto: DependenciasAuth = {
  cliente: clienteApi,
  guardarSesion,
  cerrarSesionLocal,
  obtenerRefreshToken,
  actualizarUsuario: actualizarUsuarioSesion,
  purgarDatosUsuario: purgarDatosUsuarioLocal,
};

export class AuthService {
  constructor(private readonly deps: DependenciasAuth = dependenciasPorDefecto) {}

  /** E-01: crea la cuenta y deja la sesión iniciada. */
  async registrar(datos: RegistroPeticion): Promise<RespuestaAuth> {
    const auth = await this.deps.cliente.post<RespuestaAuth>(RUTAS_AUTH_API.registro, {
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim(),
      password: datos.password,
      aceptaAviso: true,
    });
    await this.deps.guardarSesion(auth);
    return auth;
  }

  /** E-02: inicia sesión y persiste los tokens. */
  async iniciarSesion(datos: LoginPeticion): Promise<RespuestaAuth> {
    const auth = await this.deps.cliente.post<RespuestaAuth>(RUTAS_AUTH_API.login, {
      correo: datos.correo.trim(),
      password: datos.password,
    });
    await this.deps.guardarSesion(auth);
    return auth;
  }

  /**
   * E-06: actualiza el nombre visible del usuario autenticado y refresca el
   * resumen persistido (el `@usuario` del mockup no existe en el modelo).
   */
  async actualizarPerfil(nombre: string): Promise<UsuarioResumen> {
    const cuerpo: ActualizarPerfilPeticion = { nombre: nombre.trim() };
    const usuario = await this.deps.cliente.patch<UsuarioResumen>(
      RUTAS_AUTH_API.perfil,
      cuerpo,
    );
    await this.deps.actualizarUsuario(usuario);
    return usuario;
  }

  /**
   * E-04 + limpieza local. La llamada al servidor es best-effort: sin red (o
   * con un token ya revocado) la sesión local se cierra y los datos del
   * usuario se purgan igualmente.
   */
  async cerrarSesion(): Promise<void> {
    try {
      const refreshToken = await this.deps.obtenerRefreshToken();
      if (refreshToken !== null) {
        await this.deps.cliente.post<void>(RUTAS_AUTH_API.logout, { refreshToken });
      }
    } catch {
      // Best-effort: el cierre local no depende del servidor.
    }

    await this.deps.cerrarSesionLocal();
    await this.deps.purgarDatosUsuario();
  }
}

export const authService = new AuthService();
