import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  EstadoFavorito,
  EstadoFavoritoConsulta,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { FichasService } from '../../anfitriones';
import { FavoritoRepository } from '../repositories/favorito.repository';

/** Botón "Guardar" (E-52). */
@Injectable()
export class FavoritosService {
  constructor(
    private readonly favoritos: FavoritoRepository,
    private readonly fichas: FichasService,
  ) {}

  async agregar(
    fichaId: string,
    usuario: UsuarioAutenticado,
  ): Promise<EstadoFavorito> {
    await this.validarFicha(fichaId);
    await this.favoritos.agregar(usuario.id, fichaId);
    return { fichaId, favorito: true };
  }

  async quitar(
    fichaId: string,
    usuario: UsuarioAutenticado,
  ): Promise<EstadoFavorito> {
    await this.validarFicha(fichaId);
    await this.favoritos.quitar(usuario.id, fichaId);
    return { fichaId, favorito: false };
  }

  /** GET /fichas/:id/favorito: estado para pintar el botón. */
  async consultar(
    fichaId: string,
    usuario: UsuarioAutenticado,
  ): Promise<EstadoFavoritoConsulta> {
    await this.validarFicha(fichaId);
    return {
      esFavorito: await this.favoritos.existe(usuario.id, fichaId),
    };
  }

  private async validarFicha(fichaId: string): Promise<void> {
    if (!(await this.fichas.existeFicha(fichaId))) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Ficha no encontrada.',
      });
    }
  }
}
