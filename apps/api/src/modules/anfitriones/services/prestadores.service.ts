import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rol } from '@trekko/contracts';
import { AuthService, type UsuarioPublicoDto } from '../../auth';
import type {
  CambiosPrestador,
  DatosNuevoPrestador,
  FilaPrestador,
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
