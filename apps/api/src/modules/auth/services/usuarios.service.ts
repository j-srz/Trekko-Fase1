import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EstadoCuenta, Rol } from '@trekko/contracts';
import type { RespuestaPaginada } from '@trekko/contracts';
import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { AppConfig } from '../../../config/configuration';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import type { AdminUsuariosQueryDto } from '../dto/admin-usuarios.query.dto';
import type { AdminUsuario } from '../dto/admin-usuario.dto';
import type { Usuario } from '../entities/usuario.entity';
import { UsuarioRepository } from '../repositories/usuario.repository';

/**
 * Reglas de negocio de la cuenta (BACK-02 t1/t3/t9). No conoce HTTP salvo por
 * las excepciones del contrato; todo el SQL vive en el repository.
 */
@Injectable()
export class UsuariosService {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async registrar(datos: {
    nombre: string;
    correo: string;
    password: string;
  }): Promise<Usuario> {
    const correo = datos.correo.toLowerCase();
    // Comprobación previa: evita gastar un hash bcrypt y, sobre todo, un
    // INSERT fallido cuyos parámetros incluirían el hash en el log de TypeORM.
    if (await this.usuarios.buscarPorCorreo(correo)) {
      throw this.correoEnUso();
    }

    const costo = this.config.get('jwt.bcryptCost', { infer: true });
    const hashPassword = await bcrypt.hash(datos.password, costo);

    const usuario = await this.usuarios.crear({
      nombre: datos.nombre,
      correo,
      hashPassword,
      roles: [Rol.Explorador],
      modoActivo: Rol.Explorador,
      estado: EstadoCuenta.Activa,
      aceptoAvisoEn: new Date(),
    });

    if (!usuario) {
      throw this.correoEnUso();
    }

    return usuario;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.usuarios.buscarPorId(id);
  }

  async buscarPorCorreoConHash(correo: string): Promise<Usuario | null> {
    return this.usuarios.buscarPorCorreoConHash(correo.toLowerCase());
  }

  async listarAdmin(
    filtros: AdminUsuariosQueryDto,
  ): Promise<RespuestaPaginada<AdminUsuario>> {
    const { filas, total } = await this.usuarios.listarAdmin(filtros);
    return respuestaPaginada(
      filas.map((usuario) => ({
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        roles: usuario.roles,
        estado: usuario.estado,
        fechaRegistro: usuario.fechaRegistro.toISOString(),
      })),
      { page: filtros.page, limit: filtros.limit, total },
    );
  }

  /** bcrypt trunca en 72 bytes; el DTO ya validó el rango. */
  async verificarPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Hash ficticio con el MISMO costo que los reales: el login de un correo
   * inexistente tarda ≈ lo mismo que uno existente (BACK-02 t4).
   */
  async generarHashFicticio(): Promise<string> {
    const costo = this.config.get('jwt.bcryptCost', { infer: true });
    return bcrypt.hash(randomUUID(), costo);
  }

  async actualizarNombre(id: string, nombre: string): Promise<Usuario> {
    const usuario = await this.usuarios.actualizarNombre(id, nombre);
    if (!usuario) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Usuario no encontrado.',
      });
    }
    return usuario;
  }

  async cambiarModo(id: string, modo: Rol): Promise<Usuario> {
    const usuario = await this.buscarObligatorio(id);

    // 01 §4: el modo activo debe ser un rol que el usuario YA posee.
    if (!usuario.roles.includes(modo)) {
      throw new ForbiddenException({
        codigo: 'SIN_PERMISO',
        mensaje: 'No puedes activar un modo que no posees.',
      });
    }

    if (usuario.modoActivo === modo) {
      return usuario;
    }

    const actualizado = await this.usuarios.actualizarModo(id, modo);
    if (!actualizado) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Usuario no encontrado.',
      });
    }
    return actualizado;
  }

  /**
   * Otorga un rol. Nunca `admin` por API pública (BACK-02 §8); el rol admin
   * solo lo asigna el seed o una operación interna autorizada.
   */
  async otorgarRol(id: string, rol: Rol): Promise<Usuario> {
    this.prohibirAdmin(rol);
    const usuario = await this.buscarObligatorio(id);

    if (usuario.roles.includes(rol)) {
      return usuario;
    }

    const actualizado = await this.usuarios.actualizarRolesYModo(
      id,
      [...usuario.roles, rol],
      usuario.modoActivo,
    );
    if (!actualizado) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Usuario no encontrado.',
      });
    }
    return actualizado;
  }

  /**
   * Retira un rol. Si era el modo activo, cambia a otro rol poseído para no
   * violar `ck_usuario_modo_en_roles`; nunca deja la lista vacía.
   */
  async retirarRol(id: string, rol: Rol): Promise<Usuario> {
    this.prohibirAdmin(rol);
    const usuario = await this.buscarObligatorio(id);

    if (!usuario.roles.includes(rol)) {
      return usuario;
    }

    const roles = usuario.roles.filter((actual) => actual !== rol);
    if (roles.length === 0) {
      throw new ConflictException({
        codigo: 'ESTADO_INVALIDO',
        mensaje: 'La cuenta debe conservar al menos un rol.',
      });
    }

    const modoActivo = roles.includes(usuario.modoActivo)
      ? usuario.modoActivo
      : roles[0];

    const actualizado = await this.usuarios.actualizarRolesYModo(
      id,
      roles,
      modoActivo,
    );
    if (!actualizado) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Usuario no encontrado.',
      });
    }
    return actualizado;
  }

  private async buscarObligatorio(id: string): Promise<Usuario> {
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Usuario no encontrado.',
      });
    }
    return usuario;
  }

  private prohibirAdmin(rol: Rol): void {
    if (rol === Rol.Admin) {
      throw new ForbiddenException({
        codigo: 'SIN_PERMISO',
        mensaje: 'El rol admin no se gestiona por la API pública.',
      });
    }
  }

  /** 409 genérico: no confirma que el correo exista (BACK-02 §6). */
  private correoEnUso(): ConflictException {
    return new ConflictException({
      codigo: 'CORREO_EN_USO',
      mensaje: 'No fue posible completar el registro.',
    });
  }
}
