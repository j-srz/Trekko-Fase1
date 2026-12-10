import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CheckIn, CrearCheckInPeticion } from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { FichasService } from '../../anfitriones';
import { CheckInRepository } from '../repositories/check-in.repository';
import { aCheckIn } from './presentacion-reputacion';

/** Check-in online idempotente por `opId` (E-31). */
@Injectable()
export class CheckInsService {
  constructor(
    private readonly checkIns: CheckInRepository,
    private readonly fichas: FichasService,
  ) {}

  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearCheckInPeticion,
  ): Promise<{ checkIn: CheckIn; creado: boolean }> {
    if (!(await this.fichas.existeFicha(dto.fichaId))) {
      throw noEncontrado();
    }

    const { fila, creado } = await this.checkIns.insertarIdempotente({
      usuarioId: usuario.id,
      fichaId: dto.fichaId,
      opId: dto.opId,
      metodo: dto.metodo,
      lat: dto.ubicacion?.lat ?? null,
      lng: dto.ubicacion?.lng ?? null,
      precisionM: dto.precisionM ?? null,
      distanciaM: dto.distanciaM ?? null,
      duracionMin: dto.duracionMin ?? null,
      fecha: dto.fecha ?? null,
    });

    if (!fila) {
      throw noEncontrado();
    }
    if (fila.usuario_id !== usuario.id) {
      throw new BadRequestException({
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'El opId pertenece a otro usuario.',
      });
    }

    return { checkIn: aCheckIn(fila), creado };
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ficha no encontrada.',
  });
}
