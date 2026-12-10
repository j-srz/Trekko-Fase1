import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EstadoCuenta, Rol } from '@trekko/contracts';
import { Repository } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';

/** Datos mínimos para crear una cuenta local (BACK-02 t3). */
export interface NuevoUsuario {
  nombre: string;
  correo: string;
  hashPassword: string;
  roles: Rol[];
  modoActivo: Rol;
  estado: EstadoCuenta;
  aceptoAvisoEn: Date;
}

export interface FiltrosAdminUsuarios {
  page: number;
  limit: number;
  estado?: EstadoCuenta;
  q?: string;
}

export interface ResultadoAdminUsuarios {
  filas: Usuario[];
  total: number;
}

/**
 * ÚNICO acceso a la tabla `usuario` (01 §2.2 R3). El service nunca ve SQL ni
 * el driver de PostgreSQL.
 */
@Injectable()
export class UsuarioRepository {
  constructor(
    @InjectRepository(Usuario)
    private readonly repositorio: Repository<Usuario>,
  ) {}

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.repositorio.findOne({ where: { id } });
  }

  async buscarPorCorreo(correo: string): Promise<Usuario | null> {
    return this.repositorio.findOne({ where: { correo } });
  }

  async listarAdmin(
    filtros: FiltrosAdminUsuarios,
  ): Promise<ResultadoAdminUsuarios> {
    const consulta = this.repositorio
      .createQueryBuilder('usuario')
      .select([
        'usuario.id',
        'usuario.nombre',
        'usuario.correo',
        'usuario.roles',
        'usuario.estado',
        'usuario.fechaRegistro',
      ])
      .orderBy('usuario.fechaRegistro', 'DESC')
      .addOrderBy('usuario.id', 'DESC')
      .skip((filtros.page - 1) * filtros.limit)
      .take(filtros.limit);

    if (filtros.estado) {
      consulta.andWhere('usuario.estado = :estado', {
        estado: filtros.estado,
      });
    }
    if (filtros.q) {
      consulta.andWhere(
        '(usuario.nombre ILIKE :busqueda OR usuario.correo ILIKE :busqueda)',
        { busqueda: `%${filtros.q}%` },
      );
    }

    const [filas, total] = await consulta.getManyAndCount();
    return { filas, total };
  }

  /** Solo el login necesita el hash (columna `select: false`). */
  async buscarPorCorreoConHash(correo: string): Promise<Usuario | null> {
    return this.repositorio
      .createQueryBuilder('usuario')
      .addSelect('usuario.hashPassword')
      .where('usuario.correo = :correo', { correo })
      .getOne();
  }

  /**
   * Crea la cuenta sin lanzar la violación de `uq_usuario_correo`:
   * `ON CONFLICT DO NOTHING` evita que TypeORM registre en el log de errores
   * un INSERT con el hash bcrypt entre sus parámetros (BACK-02 §6).
   * Devuelve `null` si el correo ya existía (incluida una carrera).
   */
  async crear(datos: NuevoUsuario): Promise<Usuario | null> {
    const filas = (await this.repositorio.query(
      `
      INSERT INTO usuario
        (nombre, correo, hash_password, roles, modo_activo, estado, acepto_aviso_en)
      VALUES
        ($1, $2, $3, $4::rol_usuario[], $5::rol_usuario, $6::estado_cuenta, $7)
      ON CONFLICT (correo) DO NOTHING
      RETURNING id
      `,
      [
        datos.nombre,
        datos.correo,
        datos.hashPassword,
        datos.roles,
        datos.modoActivo,
        datos.estado,
        datos.aceptoAvisoEn,
      ],
    )) as Array<{ id: string }>;

    if (filas.length === 0) {
      return null;
    }

    return this.buscarPorId(filas[0].id);
  }

  async actualizarNombre(id: string, nombre: string): Promise<Usuario | null> {
    await this.repositorio.update(id, { nombre });
    return this.buscarPorId(id);
  }

  async actualizarModo(id: string, modoActivo: Rol): Promise<Usuario | null> {
    await this.repositorio.update(id, { modoActivo });
    return this.buscarPorId(id);
  }

  /** Otorgar o retirar un rol puede cambiar también el modo activo. */
  async actualizarRolesYModo(
    id: string,
    roles: Rol[],
    modoActivo: Rol,
  ): Promise<Usuario | null> {
    await this.repositorio.update(id, { roles, modoActivo });
    return this.buscarPorId(id);
  }
}
