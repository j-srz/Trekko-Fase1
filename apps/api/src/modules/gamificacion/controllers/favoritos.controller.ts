import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type {
  EstadoFavorito,
  EstadoFavoritoConsulta,
} from '@trekko/contracts';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import {
  EstadoFavoritoConsultaDto,
  EstadoFavoritoDto,
} from '../dto/reputacion.dto';
import { FavoritosService } from '../services/favoritos.service';

/**
 * E-52: favoritos. El contrato no fija la forma y el esquema B4 ya tiene
 * `favorito`; se usa el par POST/DELETE idempotente sobre la ficha.
 */
@ApiTags('favoritos')
@ApiBearerAuth()
@Controller('fichas/:id/favorito')
export class FavoritosController {
  constructor(private readonly favoritos: FavoritosService) {}

  @Get()
  @ApiOperation({ summary: 'Consulta si la ficha es favorita' })
  @ApiOkResponse({ type: EstadoFavoritoConsultaDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  consultar(
    @Param('id') fichaId: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<EstadoFavoritoConsulta> {
    return this.favoritos.consultar(fichaId, usuario);
  }

  @Post()
  @ApiOperation({ summary: 'Marca una ficha como favorita (E-52)' })
  @ApiOkResponse({ type: EstadoFavoritoDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  agregar(
    @Param('id') fichaId: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<EstadoFavorito> {
    return this.favoritos.agregar(fichaId, usuario);
  }

  @Delete()
  @HttpCode(200)
  @ApiOperation({ summary: 'Quita una ficha de favoritos (E-52)' })
  @ApiOkResponse({ type: EstadoFavoritoDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  quitar(
    @Param('id') fichaId: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<EstadoFavorito> {
    return this.favoritos.quitar(fichaId, usuario);
  }
}
