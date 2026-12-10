import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rol } from '@trekko/contracts';
import { AuthService, type UsuarioPublicoDto } from '../../auth';
import type {
  CambiosPrestador,
  DatosNuevoPrestador,
  FilaPrestador,
  FiltrosPrestadorAdmin,
  ResultadoPrestadorAdmin,
} from '../repositories/prestador.repository';
import { PrestadorRepository } from '../repositories/prestador.repository';

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Reglas de negocio del prestador (OLA-2-B1). No expone HTTP todavía: los
 * endpoints `POST/GET/PATCH /prestadores` son de B5 (guía §8).
 */
@Injectable()
export class PrestadoresService {
  constructor(
    private readonly prestadores: PrestadorRepository,
    private readonly auth: AuthService,
  ) {}

  async crear(datos: DatosNuevoPrestador): Promise<FilaPrestador> {
    if (datos.usuarioId !== null) {
      await this.prepararUsuario(datos.usuarioId);
    }
    return this.prestadores.crear(datos);
  }

  async obtener(id: string): Promise<FilaPrestador> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }
    const fila = await this.prestadores.buscarPorId(id);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  async obtenerPorUsuario(usuarioId: string): Promise<FilaPrestador | null> {
    return this.prestadores.buscarPorUsuario(usuarioId);
  }

  /**
   * POST /prestadores (E-47): un prestador por cuenta. El `usuario_id` sale
   * del token y el rol `anfitrion` se otorga en `crear`.
   */
  async crearParaUsuario(
    usuarioId: string,
    datos: Omit<DatosNuevoPrestador, 'usuarioId'>,
  ): Promise<FilaPrestador> {
    const existente = await this.prestadores.buscarPorUsuario(usuarioId);
    if (existente) {
      throw new ConflictException({
        codigo: 'OPERACION_DUPLICADA',
        mensaje: 'La cuenta ya tiene un prestador registrado.',
      });
    }
    return this.crear({ ...datos, usuarioId });
  }

  /** GET /prestadores/mio: 404 si la cuenta no ha registrado prestador. */
  async obtenerMio(usuarioId: string): Promise<FilaPrestador> {
    const fila = await this.prestadores.buscarPorUsuario(usuarioId);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  /** PATCH /prestadores/mio: sin `usuarioId`, `verificado` ni `estado`. */
  async actualizarMio(
    usuarioId: string,
    cambios: CambiosPrestador,
  ): Promise<FilaPrestador> {
    const fila = await this.obtenerMio(usuarioId);
    const { usuarioId: _usuario, verificado: _v, estado: _e, ...permitidos } =
      cambios;
    if (Object.keys(permitidos).length === 0) {
      throw datosInvalidos(
        'cuerpo',
        'Debe indicar al menos un campo para actualizar.',
      );
    }
    return this.actualizar(fila.id, permitidos);
  }

  /** GET /admin/prestadores (soporte del panel §8). */
  async listarAdmin(
    filtros: FiltrosPrestadorAdmin,
  ): Promise<ResultadoPrestadorAdmin> {
    return this.prestadores.listarAdmin(filtros);
  }

  async actualizar(
    id: string,
    cambios: CambiosPrestador,
  ): Promise<FilaPrestador> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }
    if (cambios.usuarioId !== undefined && cambios.usuarioId !== null) {
      await this.prepararUsuario(cambios.usuarioId);
    }
    if (Object.keys(cambios).length === 0) {
      throw datosInvalidos(
        'cuerpo',
        'Debe indicar al menos un campo para actualizar.',
      );
    }

    const fila = await this.prestadores.actualizar(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  /**
   * Valida la cuenta vinculada y le otorga `anfitrion` si falta. No existe un
   * rol `prestador` en el enum de Fase 1 (decisión OLA2B1-02).
   */
  private async prepararUsuario(usuarioId: string): Promise<void> {
    let usuario: UsuarioPublicoDto;
    try {
      usuario = await this.auth.obtenerPerfil(usuarioId);
    } catch {
      throw datosInvalidos('usuarioId', 'El usuario indicado no existe.');
    }

    if (!usuario.roles.includes(Rol.Anfitrion)) {
      await this.auth.otorgarRol(usuarioId, Rol.Anfitrion);
    }
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Prestador no encontrado.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
