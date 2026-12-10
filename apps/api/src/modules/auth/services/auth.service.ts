import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type OnModuleInit,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  EstadoCuenta,
  Rol,
  type ActualizarPerfilPeticion,
  type CambioModoPeticion,
  type LoginPeticion,
  type RefreshPeticion,
  type RegistroPeticion,
  type RespuestaAuth,
} from '@trekko/contracts';
import { UsuarioPublicoDto } from '../dto/usuario-publico.dto';
import type { Usuario } from '../entities/usuario.entity';
import {
  EVENTO_USUARIO_REGISTRADO,
  UsuarioRegistradoEvent,
} from '../events/usuario-registrado.event';
import { TokenService, type ContextoSesion } from './token.service';
import { UsuariosService } from './usuarios.service';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';

/**
 * Casos de uso de autenticación y perfiles (BACK-02 t3–t9).
 * Mensajes genéricos: nunca se revela si el correo existe.
 */
@Injectable()
export class AuthService implements OnModuleInit {
  /** Hash de costo real usado cuando el correo NO existe (t4, tiempos). */
  private hashFicticio?: string;

  constructor(
    private readonly usuarios: UsuariosService,
    private readonly tokens: TokenService,
    private readonly eventos: EventEmitter2,
  ) {}

  async onModuleInit(): Promise<void> {
    this.hashFicticio = await this.usuarios.generarHashFicticio();
  }

  /** POST /auth/register */
  async registrar(
    datos: RegistroPeticion,
    contexto: ContextoSesion = {},
  ): Promise<RespuestaAuth> {
    const usuario = await this.usuarios.registrar(datos);

    // 01 §6: el evento se emite después de persistir la cuenta.
    this.eventos.emit(
      EVENTO_USUARIO_REGISTRADO,
      new UsuarioRegistradoEvent(usuario.id, usuario.correo),
    );

    const tokens = await this.tokens.crearSesion(usuario, contexto);
    return { usuario: UsuarioPublicoDto.desde(usuario), tokens };
  }

  /** POST /auth/login */
  async login(
    datos: LoginPeticion,
    contexto: ContextoSesion = {},
  ): Promise<RespuestaAuth> {
    const usuario = await this.usuarios.buscarPorCorreoConHash(datos.correo);
    const hash = usuario?.hashPassword ?? (await this.obtenerHashFicticio());
    const coincide = await this.usuarios.verificarPassword(datos.password, hash);

    // Mismo 401 y mensaje para correo inexistente y contraseña incorrecta.
    if (!usuario || usuario.hashPassword === null || !coincide) {
      throw credencialesInvalidas();
    }

    // La contraseña ya era correcta: solo así se revela el estado de cuenta.
    if (usuario.estado !== EstadoCuenta.Activa) {
      throw cuentaSuspendida();
    }

    const tokens = await this.tokens.crearSesion(usuario, contexto);
    return { usuario: UsuarioPublicoDto.desde(usuario), tokens };
  }

  /** POST /auth/refresh (rotación + detección de reutilización). */
  async refrescar(
    datos: RefreshPeticion,
    contexto: ContextoSesion = {},
  ): Promise<RespuestaAuth> {
    const fila = await this.tokens.buscarRefresh(datos.refreshToken);
    if (!fila) {
      throw noAutenticado();
    }

    if (fila.revocadoEn !== null) {
      throw noAutenticado();
    }

    // Token ya consumido: alguien lo reutiliza → se revoca toda la familia.
    if (fila.usadoEn !== null) {
      await this.tokens.revocarFamilia(fila.familiaId);
      throw noAutenticado();
    }

    if (new Date(fila.expiraEn).getTime() <= Date.now()) {
      await this.tokens.revocarFamilia(fila.familiaId);
      throw noAutenticado();
    }

    const usuario = await this.usuarios.buscarPorId(fila.usuarioId);
    if (!usuario) {
      await this.tokens.revocarFamilia(fila.familiaId);
      throw noAutenticado();
    }

    if (usuario.estado !== EstadoCuenta.Activa) {
      throw cuentaSuspendida();
    }

    const tokens = await this.tokens.rotarSesion(usuario, fila, contexto);
    return { usuario: UsuarioPublicoDto.desde(usuario), tokens };
  }

  /** POST /auth/logout: revoca la familia del refresh; idempotente. */
  async cerrarSesion(datos: RefreshPeticion): Promise<void> {
    const fila = await this.tokens.buscarRefresh(datos.refreshToken);
    if (fila) {
      await this.tokens.revocarFamilia(fila.familiaId);
    }
  }

  /** GET /perfil */
  async obtenerPerfil(usuarioId: string): Promise<UsuarioPublicoDto> {
    return UsuarioPublicoDto.desde(await this.usuarioObligatorio(usuarioId));
  }

  /**
   * Identificación opcional para endpoints `@Publico()` (OLA-2-B5). Solo se
   * usa para ampliar lo visible (borradores propios, aportes propios); un
   * token ausente, inválido o de una cuenta no activa se trata como anónimo.
   */
  async identificarOpcional(
    autorizacion: string | undefined,
  ): Promise<UsuarioAutenticado | null> {
    if (!autorizacion) {
      return null;
    }
    const [esquema, token] = autorizacion.split(' ');
    if (esquema?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }

    const payload = await this.tokens.verificarAccess(token);
    if (!payload || typeof payload.sub !== 'string') {
      return null;
    }

    const usuario = await this.usuarios.buscarPorId(payload.sub);
    if (!usuario || usuario.estado !== EstadoCuenta.Activa) {
      return null;
    }

    return {
      id: usuario.id,
      roles: [...usuario.roles],
      modo: usuario.modoActivo,
    };
  }

  /** PATCH /perfil (solo el nombre). */
  async actualizarPerfil(
    usuarioId: string,
    datos: ActualizarPerfilPeticion,
  ): Promise<UsuarioPublicoDto> {
    const usuario = await this.usuarios.actualizarNombre(
      usuarioId,
      datos.nombre,
    );
    return UsuarioPublicoDto.desde(usuario);
  }

  /** POST /perfil/modo (solo un rol que ya posee). */
  async cambiarModo(
    usuarioId: string,
    datos: CambioModoPeticion,
  ): Promise<UsuarioPublicoDto> {
    const usuario = await this.usuarios.cambiarModo(usuarioId, datos.modo);
    return UsuarioPublicoDto.desde(usuario);
  }

  /**
   * API pública para otros módulos (`index.ts`). Gamificación y anfitriones
   * otorgan/retiran roles; `admin` queda prohibido (BACK-02 t9).
   */
  async otorgarRol(usuarioId: string, rol: Rol): Promise<UsuarioPublicoDto> {
    this.prohibirAdmin(rol);
    return UsuarioPublicoDto.desde(
      await this.usuarios.otorgarRol(usuarioId, rol),
    );
  }

  async retirarRol(usuarioId: string, rol: Rol): Promise<UsuarioPublicoDto> {
    this.prohibirAdmin(rol);
    return UsuarioPublicoDto.desde(
      await this.usuarios.retirarRol(usuarioId, rol),
    );
  }

  private async usuarioObligatorio(usuarioId: string): Promise<Usuario> {
    const usuario = await this.usuarios.buscarPorId(usuarioId);
    if (!usuario) {
      throw noAutenticado();
    }
    return usuario;
  }

  private async obtenerHashFicticio(): Promise<string> {
    this.hashFicticio ??= await this.usuarios.generarHashFicticio();
    return this.hashFicticio;
  }

  private prohibirAdmin(rol: Rol): void {
    if (rol === Rol.Admin) {
      throw new ForbiddenException({
        codigo: 'SIN_PERMISO',
        mensaje: 'El rol admin no se gestiona por la API pública.',
      });
    }
  }
}

function credencialesInvalidas(): UnauthorizedException {
  return new UnauthorizedException({
    codigo: 'CREDENCIALES_INVALIDAS',
    mensaje: 'Correo o contraseña incorrectos.',
  });
}

function noAutenticado(): UnauthorizedException {
  return new UnauthorizedException({
    codigo: 'NO_AUTENTICADO',
    mensaje: 'No autenticado o token inválido.',
  });
}

function cuentaSuspendida(): ForbiddenException {
  return new ForbiddenException({
    codigo: 'CUENTA_SUSPENDIDA',
    mensaje: 'La cuenta no está disponible.',
  });
}
