import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CrearMediaPeticion, Media } from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { MediaRepository } from '../repositories/media.repository';
import { NegocioRepository } from '../repositories/negocio.repository';
import { PrestadorRepository } from '../repositories/prestador.repository';
import { FichasService } from './fichas.service';
import { aMedia } from './presentacion-ola2';

/** Fotos de fichas/POIs (E-54). */
@Injectable()
export class MediaService {
  constructor(
    private readonly media: MediaRepository,
    private readonly negocios: NegocioRepository,
    private readonly prestadores: PrestadorRepository,
    private readonly fichas: FichasService,
  ) {}

  /** POST /media: dueño del prestador/negocio o admin. */
  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearMediaPeticion,
  ): Promise<Media> {
    if (!dto.fichaId && !dto.poiId) {
      throw datosInvalidos(
        'fichaId',
        'Debe indicar fichaId o poiId.',
      );
    }

    if (dto.fichaId) {
      const contexto = await this.fichas.contextoObligatorio(dto.fichaId);
      if (!this.fichas.esPropietario(contexto, usuario)) {
        throw sinPermiso();
      }
    }

    if (dto.poiId) {
      const negocioId = await this.media.negocioDePoi(dto.poiId);
      if (negocioId === undefined) {
        throw new NotFoundException({
          codigo: 'NO_ENCONTRADO',
          mensaje: 'POI no encontrado.',
        });
      }
      if (negocioId) {
        await this.validarDuenoNegocio(negocioId, usuario);
      } else if (!this.fichas.esAdmin(usuario)) {
        throw sinPermiso();
      }
    }

    const fila = await this.media.insertar({
      fichaId: dto.fichaId ?? dto.poiId ?? null,
      poiId: dto.poiId ?? null,
      url: dto.url,
      miniaturaUrl: dto.miniaturaUrl ?? null,
      alt: dto.alt ?? null,
      credito: dto.credito ?? null,
      orden: dto.orden ?? 0,
      esPortada: dto.esPortada ?? false,
    });
    return aMedia(fila);
  }

  private async validarDuenoNegocio(
    negocioId: string,
    usuario: UsuarioAutenticado,
  ): Promise<void> {
    if (this.fichas.esAdmin(usuario)) {
      return;
    }
    const negocio = await this.negocios.buscarPorId(negocioId);
    if (negocio?.propietario_id === usuario.id) {
      return;
    }
    if (negocio?.prestador_id) {
      const prestador = await this.prestadores.buscarPorId(
        negocio.prestador_id,
      );
      if (prestador?.usuario_id === usuario.id) {
        return;
      }
    }
    throw sinPermiso();
  }
}

function sinPermiso(): ForbiddenException {
  return new ForbiddenException({
    codigo: 'SIN_PERMISO',
    mensaje: 'No tienes permiso sobre este recurso.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
