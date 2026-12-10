import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Rol,
  type CrearResenaPeticion,
  type Resena,
  type ResenaFicha,
  type RespuestaPaginada,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { FichasService } from '../../anfitriones';
import { CheckInRepository } from '../repositories/check-in.repository';
import { ResenaRepository } from '../repositories/resena.repository';
import { aResena, aResenaFicha } from './presentacion-reputacion';

/** Reseñas verificadas (check-in propio) o semilla (admin) — E-31. */
@Injectable()
export class ResenasService {
  constructor(
    private readonly resenas: ResenaRepository,
    private readonly checkIns: CheckInRepository,
    private readonly fichas: FichasService,
  ) {}

  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearResenaPeticion,
  ): Promise<Resena> {
    // OLA-4: el `opId` del reintento devuelve la reseña ya creada.
    if (dto.opId) {
      const previa = await this.resenas.buscarPorOpId(dto.opId);
      if (previa) {
        if (previa.usuario_id !== usuario.id) {
          throw datosInvalidos('opId', 'La operación pertenece a otro usuario.');
        }
        return aResena(previa);
      }
    }

    if (!(await this.fichas.existeFicha(dto.fichaId))) {
      throw noEncontradoFicha();
    }

    if (dto.origen === 'semilla') {
      if (!usuario.roles.includes(Rol.Admin)) {
        throw sinPermiso('Solo un administrador puede crear reseñas semilla.');
      }
    } else {
      await this.validarCheckIn(usuario, dto);
    }

    const fila = await this.resenas.insertar({
      usuarioId: usuario.id,
      fichaId: dto.fichaId,
      checkInId: dto.origen === 'verificada' ? (dto.checkInId ?? null) : null,
      calificacion: dto.calificacion,
      texto: dto.texto ?? null,
      origen: dto.origen,
      opId: dto.opId ?? null,
    });

    if (dto.criterios && dto.criterios.length > 0) {
      await this.resenas.insertarCriterios(fila.id, dto.criterios);
    }
    await this.resenas.recalcularCalificacion(dto.fichaId);

    return aResena(fila);
  }

  /** GET /fichas/:id/resenas: visibles, incluidas semilla, con autor resumido. */
  async listarPublicas(
    fichaId: string,
    page: number,
    limit: number,
    usuario: UsuarioAutenticado | null,
  ): Promise<RespuestaPaginada<ResenaFicha>> {
    await this.fichas.contextoVisible(fichaId, usuario);
    const { filas, total } = await this.resenas.listarVisiblesPorFicha(
      fichaId,
      page,
      limit,
    );
    return respuestaPaginada(filas.map(aResenaFicha), {
      page,
      limit,
      total,
    });
  }

  /** PATCH /admin/resenas/:id: ocultar o mostrar. */
  async moderar(id: string, oculta: boolean): Promise<Resena> {
    const fila = await this.resenas.actualizarOculta(id, oculta);
    if (!fila) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Reseña no encontrada.',
      });
    }
    await this.resenas.recalcularCalificacion(fila.ficha_id);
    return aResena(fila);
  }

  private async validarCheckIn(
    usuario: UsuarioAutenticado,
    dto: CrearResenaPeticion,
  ): Promise<void> {
    if (!dto.checkInId) {
      throw new BadRequestException({
        codigo: 'RESENA_SIN_CHECKIN',
        mensaje: 'Una reseña verificada exige un check-in propio.',
      });
    }

    const checkIn = await this.checkIns.buscarPorId(dto.checkInId);
    if (!checkIn) {
      throw datosInvalidos('checkInId', 'El check-in no existe.');
    }
    if (checkIn.usuario_id !== usuario.id) {
      throw sinPermiso('El check-in pertenece a otro usuario.');
    }
    if (checkIn.ficha_id !== dto.fichaId) {
      throw datosInvalidos(
        'checkInId',
        'El check-in no corresponde a la ficha reseñada.',
      );
    }

    const existente = await this.resenas.buscarPorCheckIn(dto.checkInId);
    if (existente) {
      throw new ConflictException({
        codigo: 'OPERACION_DUPLICADA',
        mensaje: 'Ese check-in ya tiene una reseña.',
      });
    }
  }
}

function noEncontradoFicha(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ficha no encontrada.',
  });
}

function sinPermiso(mensaje: string): ForbiddenException {
  return new ForbiddenException({ codigo: 'SIN_PERMISO', mensaje });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
