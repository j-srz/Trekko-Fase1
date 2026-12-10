import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Aporte,
  CrearAportePeticion,
  RespuestaPaginada,
} from '@trekko/contracts';
import { Rol } from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { FichasService } from '../../anfitriones';
import { AporteRepository } from '../repositories/aporte.repository';
import type {
  EstadoAporte,
  FiltrosAporteAdmin,
} from '../repositories/aporte.repository';
import { CheckInRepository } from '../repositories/check-in.repository';
import { aAporte } from './presentacion-reputacion';

/** Aportes de la comunidad (E-52) y su moderación (E-57). */
@Injectable()
export class AportesService {
  constructor(
    private readonly aportes: AporteRepository,
    private readonly checkIns: CheckInRepository,
    private readonly fichas: FichasService,
  ) {}

  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearAportePeticion,
  ): Promise<Aporte> {
    // OLA-4: el `opId` del reintento devuelve el aporte ya creado.
    if (dto.opId) {
      const previo = await this.aportes.buscarPorOpId(dto.opId);
      if (previo) {
        if (previo.usuario_id !== usuario.id) {
          throw datosInvalidos('opId', 'La operación pertenece a otro usuario.');
        }
        return aAporte(previo);
      }
    }

    if (!(await this.fichas.existeFicha(dto.fichaId))) {
      throw noEncontradoFicha();
    }

    if (dto.visitaVerificada === true) {
      const verificado = await this.checkIns.existePropio(
        usuario.id,
        dto.fichaId,
      );
      if (!verificado) {
        throw datosInvalidos(
          'visitaVerificada',
          'Necesitas un check-in propio en la ficha.',
        );
      }
    }

    const fila = await this.aportes.insertar({
      fichaId: dto.fichaId,
      usuarioId: usuario.id,
      tipo: dto.tipo,
      texto: dto.texto ?? null,
      duracionMin: dto.duracionMin ?? null,
      fotos: dto.fotos ?? [],
      opId: dto.opId ?? null,
    });
    return aAporte(fila);
  }

  /** GET /fichas/:id/aportes: aprobados; el autor ve los propios. */
  async listarPorFicha(
    fichaId: string,
    usuario: UsuarioAutenticado | null,
  ): Promise<Aporte[]> {
    if (!(await this.fichas.existeFicha(fichaId))) {
      throw noEncontradoFicha();
    }
    const esAdmin = usuario?.roles.includes(Rol.Admin) ?? false;
    const filas = await this.aportes.listarPorFicha(
      fichaId,
      usuario?.id ?? null,
      esAdmin,
    );
    return filas.map(aAporte);
  }

  /** GET /admin/aportes. */
  async listarAdmin(
    filtros: FiltrosAporteAdmin,
  ): Promise<RespuestaPaginada<Aporte>> {
    const { filas, total } = await this.aportes.listarAdmin(filtros);
    return respuestaPaginada(
      filas.map(aAporte),
      { page: filtros.page, limit: filtros.limit, total },
    );
  }

  /** POST /admin/aportes/:id/moderar. */
  async moderar(id: string, estado: EstadoAporte): Promise<Aporte> {
    const fila = await this.aportes.actualizarEstado(id, estado);
    if (!fila) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Aporte no encontrado.',
      });
    }
    return aAporte(fila);
  }
}

function noEncontradoFicha(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ficha no encontrada.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
