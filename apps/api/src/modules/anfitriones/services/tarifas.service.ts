import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ActualizarTarifaPeticion,
  CrearTarifaPeticion,
  Tarifa,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { FichaRepository } from '../repositories/ficha.repository';
import type { CambiosTarifa } from '../repositories/tarifa.repository';
import { TarifaRepository } from '../repositories/tarifa.repository';
import { FichasService } from './fichas.service';
import { aTarifa } from './presentacion-ola2';

/** Tarifas por ficha (E-51). Una sola base por ficha. */
@Injectable()
export class TarifasService {
  constructor(
    private readonly tarifas: TarifaRepository,
    private readonly fichas: FichasService,
    private readonly fichasRepo: FichaRepository,
  ) {}

  /** GET /fichas/:id/tarifas (público). */
  async listar(fichaId: string): Promise<Tarifa[]> {
    if (!(await this.fichasRepo.existe(fichaId))) {
      throw noEncontradoFicha();
    }
    return (await this.tarifas.listarPorFicha(fichaId)).map(aTarifa);
  }

  /** POST /fichas/:id/tarifas. */
  async crear(
    fichaId: string,
    usuario: UsuarioAutenticado,
    dto: CrearTarifaPeticion,
  ): Promise<Tarifa> {
    await this.validarPropiedad(fichaId, usuario);
    if (dto.esBase === true && (await this.tarifas.existeOtraBase(fichaId))) {
      throw operacionDuplicada();
    }

    try {
      const fila = await this.tarifas.insertar({
        fichaId,
        nombre: dto.nombre.trim(),
        tipoPersona: dto.tipoPersona,
        precio: dto.precio,
        moneda: dto.moneda ?? 'MXN',
        unidad: dto.unidad ?? 'persona',
        condiciones: dto.condiciones ?? null,
        vigenciaInicio: dto.vigenciaInicio ?? null,
        vigenciaFin: dto.vigenciaFin ?? null,
        esBase: dto.esBase ?? false,
      });
      return aTarifa(fila);
    } catch (error) {
      if (esViolacionUnica(error)) {
        throw operacionDuplicada();
      }
      throw error;
    }
  }

  /** PATCH /tarifas/:id. */
  async actualizar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: ActualizarTarifaPeticion,
  ): Promise<Tarifa> {
    const tarifa = await this.tarifas.buscarPorId(id);
    if (!tarifa) {
      throw noEncontrado();
    }
    await this.validarPropiedad(tarifa.ficha_id, usuario);

    if (
      dto.esBase === true &&
      (await this.tarifas.existeOtraBase(tarifa.ficha_id, id))
    ) {
      throw operacionDuplicada();
    }

    const cambios: CambiosTarifa = {};
    if (dto.nombre !== undefined) cambios.nombre = dto.nombre.trim();
    if (dto.tipoPersona !== undefined) cambios.tipoPersona = dto.tipoPersona;
    if (dto.precio !== undefined) cambios.precio = dto.precio;
    if (dto.moneda !== undefined) cambios.moneda = dto.moneda;
    if (dto.unidad !== undefined) cambios.unidad = dto.unidad;
    if (dto.condiciones !== undefined) cambios.condiciones = dto.condiciones;
    if (dto.vigenciaInicio !== undefined) {
      cambios.vigenciaInicio = dto.vigenciaInicio;
    }
    if (dto.vigenciaFin !== undefined) cambios.vigenciaFin = dto.vigenciaFin;
    if (dto.esBase !== undefined) cambios.esBase = dto.esBase;

    try {
      const fila = await this.tarifas.actualizar(id, cambios);
      if (!fila) {
        throw noEncontrado();
      }
      return aTarifa(fila);
    } catch (error) {
      if (esViolacionUnica(error)) {
        throw operacionDuplicada();
      }
      throw error;
    }
  }

  /** DELETE /tarifas/:id. */
  async eliminar(id: string, usuario: UsuarioAutenticado): Promise<void> {
    const tarifa = await this.tarifas.buscarPorId(id);
    if (!tarifa) {
      throw noEncontrado();
    }
    await this.validarPropiedad(tarifa.ficha_id, usuario);
    await this.tarifas.eliminar(id);
  }

  private async validarPropiedad(
    fichaId: string,
    usuario: UsuarioAutenticado,
  ): Promise<void> {
    const contexto = await this.fichas.contextoObligatorio(fichaId);
    if (!this.fichas.esPropietario(contexto, usuario)) {
      throw sinPermiso();
    }
  }
}

function esViolacionUnica(error: unknown): boolean {
  const codigo =
    (error as { driverError?: { code?: string }; code?: string }).driverError
      ?.code ?? (error as { code?: string }).code;
  return codigo === '23505';
}

/** Error de contrato final (OLA-4-B1): solo una tarifa base por ficha. */
function operacionDuplicada(): ConflictException {
  return new ConflictException({
    codigo: 'TARIFA_BASE_DUPLICADA',
    mensaje: 'La ficha ya tiene una tarifa base.',
  });
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Tarifa no encontrada.',
  });
}

function noEncontradoFicha(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ficha no encontrada.',
  });
}

function sinPermiso(): ForbiddenException {
  return new ForbiddenException({
    codigo: 'SIN_PERMISO',
    mensaje: 'No tienes permiso sobre este recurso.',
  });
}
